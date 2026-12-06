import type { AnswerItem, DiagramCard, ListCard } from "../cards/cardTypes";
import type { Grade } from "../scheduling/gradeTypes";
import { gradeListAnswer, itemKeyOf, type CardCorrections, type ItemCorrections } from "./listMatcher";
import { gradeByMistakes } from "./mistakeGrading";
import { normalizeForKey } from "./textNormalizer";

export interface RegionResult {
    regionKey: string;
    item: AnswerItem;
    itemKey: string;
    typedText: string;
    correct: boolean;
    matchedAnyLabel: boolean;
}

export interface DiagramGradeResult {
    regionResults: RegionResult[];
    correctCount: number;
    totalCount: number;
    grade: Grade;
}

// All of a diagram's labels as one list, so each label's key words are the words
// that set it apart from the other labels on the same drawing.
function buildLabelCard(card: DiagramCard): ListCard {
    const items: AnswerItem[] = [];
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        items.push(card.regions[regionIndex].item);
    }
    return {
        id: card.id,
        kind: "list",
        toolName: card.toolName,
        prompt: card.prompt,
        introductionRank: card.introductionRank,
        estimatedSeconds: card.estimatedSeconds,
        items: items,
        contrastItems: [],
        ordered: false,
        precision: card.precision,
    };
}

function isAcceptedWording(corrections: CardCorrections, itemKey: string, typedText: string): boolean {
    const itemCorrections = corrections[itemKey];
    if (itemCorrections === undefined) {
        return false;
    }
    const typedKey = normalizeForKey(typedText);
    return typedKey.length > 0 && itemCorrections.acceptedWords.includes(typedKey);
}

// A label is right when what was typed in its place names that label and no other label.
export function gradeDiagram(card: DiagramCard, typedTexts: Record<string, string>, corrections: CardCorrections): DiagramGradeResult {
    const labelCard = buildLabelCard(card);
    const regionResults: RegionResult[] = [];
    let correctCount = 0;
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        const region = card.regions[regionIndex];
        const typedText = typedTexts[region.regionKey] === undefined ? "" : typedTexts[region.regionKey];
        const itemKey = itemKeyOf(region.item);
        let correct = false;
        let matchedAnyLabel = false;
        if (normalizeForKey(typedText).length > 0) {
            const labelResult = gradeListAnswer(labelCard, typedText, corrections, false);
            matchedAnyLabel = labelResult.recalledCount > 0;
            correct = labelResult.itemResults[regionIndex].recalled && labelResult.recalledCount === 1;
            if (isAcceptedWording(corrections, itemKey, typedText)) {
                correct = true;
                matchedAnyLabel = true;
            }
        }
        if (correct) {
            correctCount += 1;
        }
        regionResults.push({
            regionKey: region.regionKey,
            item: region.item,
            itemKey: itemKey,
            typedText: typedText,
            correct: correct,
            matchedAnyLabel: matchedAnyLabel,
        });
    }
    return {
        regionResults: regionResults,
        correctCount: correctCount,
        totalCount: card.regions.length,
        grade: gradeByMistakes(card.regions.length - correctCount, card.regions.length),
    };
}

// One tap after checking: count what was typed as an accepted wording for that label from now on.
export function acceptWordingForRegion(corrections: CardCorrections, itemKey: string, typedText: string): CardCorrections {
    const updated = JSON.parse(JSON.stringify(corrections)) as CardCorrections;
    if (updated[itemKey] === undefined) {
        const emptyCorrections: ItemCorrections = {
            acceptedWords: [],
            rejectedWords: [],
        };
        updated[itemKey] = emptyCorrections;
    }
    const typedKey = normalizeForKey(typedText);
    if (typedKey.length > 0 && !updated[itemKey].acceptedWords.includes(typedKey)) {
        updated[itemKey].acceptedWords.push(typedKey);
    }
    return updated;
}
