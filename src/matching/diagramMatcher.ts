import type { AnswerItem, DiagramCard } from "../cards/cardTypes";
import type { Grade } from "../scheduling/gradeTypes";
import { gradeSorting, type GroupsGradeResult } from "./groupsMatcher";
import { gradeListAnswer, itemKeyOf, type CardCorrections, type ItemCorrections } from "./listMatcher";
import { gradeByMistakes } from "./mistakeGrading";
import { normalizeForKey } from "./textNormalizer";
import { buildNamingCard, isAcceptedWording, namesOnlyThisItem } from "./typedItemMatcher";

export interface RegionResult {
    regionKey: string;
    item: AnswerItem;
    itemKey: string;
    typedText: string;
    correct: boolean;
    matchedAnyLabel: boolean;
}

// correctCount and totalCount count the labels and, on a grown card, the details too.
export interface DiagramGradeResult {
    regionResults: RegionResult[];
    labelCorrectCount: number;
    detailResult: GroupsGradeResult | null;
    correctCount: number;
    totalCount: number;
    grade: Grade;
}

// A label is right when what was typed in its place names that label and no other label on the drawing.
// On a grown card, placedDetailKeys holds, for each label with details, the item key in each of its detail
// slots (null for an empty slot), placed by hand or typed, and every detail not under its label (or not in
// order there) is one mistake.
export function gradeDiagram(card: DiagramCard, typedTexts: Record<string, string>, corrections: CardCorrections, placedDetailKeys: Array<Array<string | null>> = []): DiagramGradeResult {
    const labelItems: AnswerItem[] = [];
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        labelItems.push(card.regions[regionIndex].item);
    }
    const labelCard = buildNamingCard(card.id, labelItems, card.precision);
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
            correct = namesOnlyThisItem(labelResult, regionIndex);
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
    const detailResult = card.details.length > 0 ? gradeSorting(card.details, placedDetailKeys) : null;
    const totalCount = card.regions.length + (detailResult === null ? 0 : detailResult.totalCount);
    const allCorrectCount = correctCount + (detailResult === null ? 0 : detailResult.correctCount);
    return {
        regionResults: regionResults,
        labelCorrectCount: correctCount,
        detailResult: detailResult,
        correctCount: allCorrectCount,
        totalCount: totalCount,
        grade: gradeByMistakes(totalCount - allCorrectCount, totalCount),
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
