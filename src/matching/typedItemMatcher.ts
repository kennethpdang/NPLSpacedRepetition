import type { AnswerItem, ListCard, SortingGroupAnswer } from "../cards/cardTypes";
import type { Precision } from "../content/contentTypes";
import { gradeListAnswer, itemKeyOf, type CardCorrections, type ListGradeResult } from "./listMatcher";
import { normalizeForKey, toContentWords, toWordForm, wordsMatch, type WordForm } from "./textNormalizer";

// Telling which of a card's items a typed answer names: a drawing's labels, and the slots of a typed
// order, groups or drawing card. Each item's key words are the words that set it apart from the card's
// other items, so with keyword precision one telling word is enough.

// The items as one list, so each item's key words are the words that set it apart from the others.
export function buildNamingCard(cardId: string, items: AnswerItem[], precision: Precision): ListCard {
    return {
        id: cardId,
        kind: "list",
        toolName: "",
        prompt: "",
        introductionRank: 0,
        estimatedSeconds: 0,
        items: items,
        contrastItems: [],
        ordered: false,
        precision: precision,
    };
}

// True when the typed text was accepted for this item with one tap after an earlier check.
export function isAcceptedWording(corrections: CardCorrections, itemKey: string, typedText: string): boolean {
    const itemCorrections = corrections[itemKey];
    if (itemCorrections === undefined) {
        return false;
    }
    const typedKey = normalizeForKey(typedText);
    return typedKey.length > 0 && itemCorrections.acceptedWords.includes(typedKey);
}

// Every word of an item's official wording and of its other accepted wordings.
function collectItemWords(item: AnswerItem): WordForm[] {
    const itemWords: WordForm[] = [];
    const wordings = [item.officialText].concat(item.alternatives);
    for (let wordingIndex = 0; wordingIndex < wordings.length; wordingIndex++) {
        const words = toContentWords(wordings[wordingIndex]);
        for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
            itemWords.push(words[wordIndex]);
        }
    }
    return itemWords;
}

function isItemWord(typedWord: string, itemWords: WordForm[]): boolean {
    const typedForm = toWordForm(typedWord, -1);
    for (let wordIndex = 0; wordIndex < itemWords.length; wordIndex++) {
        if (wordsMatch(typedForm, itemWords[wordIndex])) {
            return true;
        }
    }
    return false;
}

// True when the typed text names this item and no other. A word of the item's own wording may name
// another item too, as "Jesus" does in "Jesus came down": that still counts.
export function namesOnlyThisItem(namingResult: ListGradeResult, itemIndex: number): boolean {
    const itemResult = namingResult.itemResults[itemIndex];
    if (!itemResult.recalled) {
        return false;
    }
    const itemWords = collectItemWords(itemResult.item);
    for (let resultIndex = 0; resultIndex < namingResult.itemResults.length; resultIndex++) {
        const otherResult = namingResult.itemResults[resultIndex];
        if (resultIndex === itemIndex || !otherResult.recalled) {
            continue;
        }
        for (let wordIndex = 0; wordIndex < otherResult.matchedWords.length; wordIndex++) {
            if (!isItemWord(otherResult.matchedWords[wordIndex], itemWords)) {
                return false;
            }
        }
    }
    return true;
}

// Each item once: items worded the same, such as "Train them to share" under two labels, are one item to name.
function listDistinctItems(items: AnswerItem[]): AnswerItem[] {
    const distinctItems: AnswerItem[] = [];
    const seenKeys = new Set<string>();
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        const itemKey = itemKeyOf(items[itemIndex]);
        if (!seenKeys.has(itemKey)) {
            seenKeys.add(itemKey);
            distinctItems.push(items[itemIndex]);
        }
    }
    return distinctItems;
}

// The key of the one item the typed text names, or null when it names none, or more than one.
function recognizeTypedItem(namingCard: ListCard, typedText: string): string | null {
    if (normalizeForKey(typedText).length === 0) {
        return null;
    }
    const namingResult = gradeListAnswer(namingCard, typedText, {}, false);
    let namedKey: string | null = null;
    for (let itemIndex = 0; itemIndex < namingCard.items.length; itemIndex++) {
        if (!namesOnlyThisItem(namingResult, itemIndex)) {
            continue;
        }
        if (namedKey !== null) {
            return null;
        }
        namedKey = itemKeyOf(namingCard.items[itemIndex]);
    }
    return namedKey;
}

// For each slot of each group, the key of the item typed there, or null. Any item of any group can be
// named in any slot, so an item typed in the wrong group counts as that item, in the wrong place. The
// result is graded like items placed by hand.
export function recognizeTypedSlots(groups: SortingGroupAnswer[], typedTexts: string[][], precision: Precision): Array<Array<string | null>> {
    const allItems: AnswerItem[] = [];
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        for (let itemIndex = 0; itemIndex < groups[groupIndex].items.length; itemIndex++) {
            allItems.push(groups[groupIndex].items[itemIndex]);
        }
    }
    const namingCard = buildNamingCard("", listDistinctItems(allItems), precision);
    const recognizedKeys: Array<Array<string | null>> = [];
    for (let groupIndex = 0; groupIndex < typedTexts.length; groupIndex++) {
        const groupKeys: Array<string | null> = [];
        for (let slotIndex = 0; slotIndex < typedTexts[groupIndex].length; slotIndex++) {
            groupKeys.push(recognizeTypedItem(namingCard, typedTexts[groupIndex][slotIndex]));
        }
        recognizedKeys.push(groupKeys);
    }
    return recognizedKeys;
}
