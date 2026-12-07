import type { AnswerItem, DiagramCard, ListCard } from "../cards/cardTypes";
import type { Grade } from "../scheduling/gradeTypes";
import { gradeSorting, type GroupsGradeResult } from "./groupsMatcher";
import { gradeListAnswer, itemKeyOf, type CardCorrections, type ItemCorrections, type ListGradeResult } from "./listMatcher";
import { gradeByMistakes } from "./mistakeGrading";
import { normalizeForKey, toContentWords, toWordForm, wordsMatch, type WordForm } from "./textNormalizer";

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

// Every word of a label's official wording and of its other accepted wordings.
function collectLabelWords(item: AnswerItem): WordForm[] {
    const labelWords: WordForm[] = [];
    const wordings = [item.officialText].concat(item.alternatives);
    for (let wordingIndex = 0; wordingIndex < wordings.length; wordingIndex++) {
        const words = toContentWords(wordings[wordingIndex]);
        for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
            labelWords.push(words[wordIndex]);
        }
    }
    return labelWords;
}

function isLabelWord(typedWord: string, labelWords: WordForm[]): boolean {
    const typedForm = toWordForm(typedWord, -1);
    for (let wordIndex = 0; wordIndex < labelWords.length; wordIndex++) {
        if (wordsMatch(typedForm, labelWords[wordIndex])) {
            return true;
        }
    }
    return false;
}

// True when the typed text names this place's label and no other label. A word of the label's own
// wording may name another label too, as "Jesus" does in "Jesus came down": that still counts.
function namesOnlyThisLabel(labelResult: ListGradeResult, regionIndex: number, labelWords: WordForm[]): boolean {
    if (!labelResult.itemResults[regionIndex].recalled) {
        return false;
    }
    for (let resultIndex = 0; resultIndex < labelResult.itemResults.length; resultIndex++) {
        const otherResult = labelResult.itemResults[resultIndex];
        if (resultIndex === regionIndex || !otherResult.recalled) {
            continue;
        }
        for (let wordIndex = 0; wordIndex < otherResult.matchedWords.length; wordIndex++) {
            if (!isLabelWord(otherResult.matchedWords[wordIndex], labelWords)) {
                return false;
            }
        }
    }
    return true;
}

// A label is right when what was typed in its place names that label and no other label. On a grown
// card, placedDetailKeys holds, for each label with details, the item key in each of its detail slots
// (null for an empty slot), and every detail not under its label (or not in order there) is one mistake.
export function gradeDiagram(card: DiagramCard, typedTexts: Record<string, string>, corrections: CardCorrections, placedDetailKeys: Array<Array<string | null>> = []): DiagramGradeResult {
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
            correct = namesOnlyThisLabel(labelResult, regionIndex, collectLabelWords(region.item));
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
