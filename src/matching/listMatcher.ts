import type { AnswerItem, ListCard } from "../cards/cardTypes";
import type { Grade } from "../scheduling/gradeTypes";
import {
    normalizeForKey,
    splitIntoTokens,
    toContentWords,
    toWordForm,
    wordsMatch,
    type WordForm,
} from "./textNormalizer";

// The two one-tap corrections, saved per card and per item.
export interface ItemCorrections {
    acceptedWords: string[];
    rejectedWords: string[];
}

export type CardCorrections = Record<string, ItemCorrections>;

export interface ItemResult {
    item: AnswerItem;
    itemKey: string;
    itemIndex: number;
    recalled: boolean;
    firstPosition: number;
    matchedWords: string[];
}

export interface ListGradeResult {
    itemResults: ItemResult[];
    recalledCount: number;
    totalCount: number;
    orderChecked: boolean;
    orderCorrect: boolean;
    typedOrder: number[];
    unrecognizedWords: string[];
    hintUsed: boolean;
    grade: Grade;
}

interface WordingMatcher {
    keyWords: WordForm[];
    allWords: WordForm[];
}

interface ItemMatcher {
    wordings: WordingMatcher[];
    acceptedWords: WordForm[];
    rejectedStems: Set<string>;
    cardStems: Set<string>;
}

export function itemKeyOf(item: AnswerItem): string {
    return normalizeForKey(item.officialText);
}

function wordingsOf(item: AnswerItem): string[] {
    const wordings: string[] = [item.officialText];
    for (let alternativeIndex = 0; alternativeIndex < item.alternatives.length; alternativeIndex++) {
        wordings.push(item.alternatives[alternativeIndex]);
    }
    return wordings;
}

function wordsOfWording(wording: string): WordForm[] {
    const contentWords = toContentWords(wording);
    if (contentWords.length > 0) {
        return contentWords;
    }
    // A wording made only of ignored words still needs something to match.
    const tokens = splitIntoTokens(wording);
    const fallbackWords: WordForm[] = [];
    for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex++) {
        fallbackWords.push(toWordForm(tokens[tokenIndex], tokenIndex));
    }
    return fallbackWords;
}

function collectStems(item: AnswerItem): Set<string> {
    const stems = new Set<string>();
    const wordings = wordingsOf(item);
    for (let wordingIndex = 0; wordingIndex < wordings.length; wordingIndex++) {
        const words = wordsOfWording(wordings[wordingIndex]);
        for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
            stems.add(words[wordIndex].stem);
        }
    }
    return stems;
}

// An item's key words are the words it does not share with the other items on the card.
// When it has none, all of its words are key words.
function buildItemMatchers(card: ListCard, corrections: CardCorrections): ItemMatcher[] {
    const stemsByItem: Set<string>[] = [];
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        stemsByItem.push(collectStems(card.items[itemIndex]));
    }
    const contrastStems = new Set<string>();
    for (let contrastIndex = 0; contrastIndex < card.contrastItems.length; contrastIndex++) {
        const stems = collectStems(card.contrastItems[contrastIndex]);
        stems.forEach((stem) => {
            contrastStems.add(stem);
        });
    }
    const cardStems = new Set<string>(contrastStems);
    for (let itemIndex = 0; itemIndex < stemsByItem.length; itemIndex++) {
        stemsByItem[itemIndex].forEach((stem) => {
            cardStems.add(stem);
        });
    }

    const matchers: ItemMatcher[] = [];
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        const item = card.items[itemIndex];
        const wordingMatchers: WordingMatcher[] = [];
        const wordings = wordingsOf(item);
        for (let wordingIndex = 0; wordingIndex < wordings.length; wordingIndex++) {
            const allWords = wordsOfWording(wordings[wordingIndex]);
            const keyWords: WordForm[] = [];
            for (let wordIndex = 0; wordIndex < allWords.length; wordIndex++) {
                const stem = allWords[wordIndex].stem;
                let sharedWithOtherItem = contrastStems.has(stem);
                for (let otherIndex = 0; otherIndex < stemsByItem.length; otherIndex++) {
                    if (otherIndex !== itemIndex && stemsByItem[otherIndex].has(stem)) {
                        sharedWithOtherItem = true;
                    }
                }
                if (!sharedWithOtherItem) {
                    keyWords.push(allWords[wordIndex]);
                }
            }
            wordingMatchers.push({
                keyWords: keyWords.length > 0 ? keyWords : allWords,
                allWords: allWords,
            });
        }

        const itemCorrections = corrections[itemKeyOf(item)];
        const acceptedWords: WordForm[] = [];
        const rejectedStems = new Set<string>();
        if (itemCorrections !== undefined) {
            for (let acceptedIndex = 0; acceptedIndex < itemCorrections.acceptedWords.length; acceptedIndex++) {
                acceptedWords.push(toWordForm(itemCorrections.acceptedWords[acceptedIndex], -1));
            }
            for (let rejectedIndex = 0; rejectedIndex < itemCorrections.rejectedWords.length; rejectedIndex++) {
                rejectedStems.add(toWordForm(itemCorrections.rejectedWords[rejectedIndex], -1).stem);
            }
        }
        matchers.push({
            wordings: wordingMatchers,
            acceptedWords: acceptedWords,
            rejectedStems: rejectedStems,
            cardStems: cardStems,
        });
    }
    return matchers;
}

// A typed word that is itself a word on the card counts only as that word, never as a misspelling
// of another one: "when" names "When?", not "Where?".
function findMatchingAnswerWords(answerWords: WordForm[], expectedWord: WordForm, rejectedStems: Set<string>, cardStems: Set<string>): WordForm[] {
    const matches: WordForm[] = [];
    for (let answerIndex = 0; answerIndex < answerWords.length; answerIndex++) {
        const answerWord = answerWords[answerIndex];
        if (rejectedStems.has(answerWord.stem)) {
            continue;
        }
        const isSameWord = answerWord.stem === expectedWord.stem || answerWord.raw === expectedWord.raw;
        if (!isSameWord && cardStems.has(answerWord.stem)) {
            continue;
        }
        if (wordsMatch(answerWord, expectedWord)) {
            matches.push(answerWord);
        }
    }
    return matches;
}

interface ItemMatch {
    recalled: boolean;
    usedWords: WordForm[];
}

function matchItem(matcher: ItemMatcher, answerWords: WordForm[], precision: ListCard["precision"]): ItemMatch {
    let bestMatch: ItemMatch = {
        recalled: false,
        usedWords: [],
    };

    for (let acceptedIndex = 0; acceptedIndex < matcher.acceptedWords.length; acceptedIndex++) {
        const matches = findMatchingAnswerWords(answerWords, matcher.acceptedWords[acceptedIndex], new Set<string>(), new Set<string>());
        if (matches.length > 0) {
            bestMatch = {
                recalled: true,
                usedWords: bestMatch.usedWords.concat(matches),
            };
        }
    }

    for (let wordingIndex = 0; wordingIndex < matcher.wordings.length; wordingIndex++) {
        const keyWords = matcher.wordings[wordingIndex].keyWords;
        const usedWords: WordForm[] = [];
        let matchedKeyWordCount = 0;
        for (let keyIndex = 0; keyIndex < keyWords.length; keyIndex++) {
            const matches = findMatchingAnswerWords(answerWords, keyWords[keyIndex], matcher.rejectedStems, matcher.cardStems);
            if (matches.length > 0) {
                matchedKeyWordCount += 1;
                for (let matchIndex = 0; matchIndex < matches.length; matchIndex++) {
                    usedWords.push(matches[matchIndex]);
                }
            }
        }
        const wordingRecalled = precision === "phrase" ? matchedKeyWordCount === keyWords.length && keyWords.length > 0 : matchedKeyWordCount > 0;
        if (wordingRecalled) {
            bestMatch = {
                recalled: true,
                usedWords: bestMatch.usedWords.concat(usedWords),
            };
        }
    }
    return bestMatch;
}

function isRecognizedByItem(answerWord: WordForm, matcher: ItemMatcher): boolean {
    if (matcher.rejectedStems.has(answerWord.stem)) {
        return false;
    }
    for (let acceptedIndex = 0; acceptedIndex < matcher.acceptedWords.length; acceptedIndex++) {
        if (wordsMatch(answerWord, matcher.acceptedWords[acceptedIndex])) {
            return true;
        }
    }
    for (let wordingIndex = 0; wordingIndex < matcher.wordings.length; wordingIndex++) {
        const allWords = matcher.wordings[wordingIndex].allWords;
        for (let wordIndex = 0; wordIndex < allWords.length; wordIndex++) {
            if (wordsMatch(answerWord, allWords[wordIndex])) {
                return true;
            }
        }
    }
    return false;
}

function decideGrade(allRecalled: boolean, orderCorrect: boolean, hintUsed: boolean): Grade {
    if (!allRecalled) {
        return "again";
    }
    if (!orderCorrect || hintUsed) {
        return "hard";
    }
    return "good";
}

export function gradeListAnswer(card: ListCard, answerText: string, corrections: CardCorrections, hintUsed: boolean): ListGradeResult {
    const answerWords = toContentWords(answerText);
    const matchers = buildItemMatchers(card, corrections);

    const itemResults: ItemResult[] = [];
    let recalledCount = 0;
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        const itemMatch = matchItem(matchers[itemIndex], answerWords, card.precision);
        let firstPosition = -1;
        const matchedWords: string[] = [];
        for (let usedIndex = 0; usedIndex < itemMatch.usedWords.length; usedIndex++) {
            const usedWord = itemMatch.usedWords[usedIndex];
            if (firstPosition === -1 || usedWord.position < firstPosition) {
                firstPosition = usedWord.position;
            }
            if (!matchedWords.includes(usedWord.raw)) {
                matchedWords.push(usedWord.raw);
            }
        }
        if (itemMatch.recalled) {
            recalledCount += 1;
        }
        itemResults.push({
            item: card.items[itemIndex],
            itemKey: itemKeyOf(card.items[itemIndex]),
            itemIndex: itemIndex,
            recalled: itemMatch.recalled,
            firstPosition: itemMatch.recalled ? firstPosition : -1,
            matchedWords: itemMatch.recalled ? matchedWords : [],
        });
    }

    const recalledInTypedOrder: ItemResult[] = [];
    for (let resultIndex = 0; resultIndex < itemResults.length; resultIndex++) {
        if (itemResults[resultIndex].recalled) {
            recalledInTypedOrder.push(itemResults[resultIndex]);
        }
    }
    recalledInTypedOrder.sort((firstResult, secondResult) => {
        return firstResult.firstPosition - secondResult.firstPosition;
    });
    const typedOrder: number[] = [];
    let orderCorrect = true;
    for (let orderIndex = 0; orderIndex < recalledInTypedOrder.length; orderIndex++) {
        typedOrder.push(recalledInTypedOrder[orderIndex].itemIndex);
        if (orderIndex > 0 && typedOrder[orderIndex] < typedOrder[orderIndex - 1]) {
            orderCorrect = false;
        }
    }
    if (!card.ordered) {
        orderCorrect = true;
    }

    const unrecognizedWords: string[] = [];
    for (let answerIndex = 0; answerIndex < answerWords.length; answerIndex++) {
        const answerWord = answerWords[answerIndex];
        let recognized = false;
        for (let matcherIndex = 0; matcherIndex < matchers.length; matcherIndex++) {
            if (isRecognizedByItem(answerWord, matchers[matcherIndex])) {
                recognized = true;
            }
        }
        if (!recognized && !unrecognizedWords.includes(answerWord.raw)) {
            unrecognizedWords.push(answerWord.raw);
        }
    }

    return {
        itemResults: itemResults,
        recalledCount: recalledCount,
        totalCount: card.items.length,
        orderChecked: card.ordered && recalledInTypedOrder.length >= 2,
        orderCorrect: orderCorrect,
        typedOrder: typedOrder,
        unrecognizedWords: unrecognizedWords,
        hintUsed: hintUsed,
        grade: decideGrade(recalledCount === card.items.length, orderCorrect, hintUsed),
    };
}

// The Hint button: the number of items and their first letters.
export function buildListHint(card: ListCard): string {
    const firstLetters: string[] = [];
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        const tokens = splitIntoTokens(card.items[itemIndex].officialText);
        firstLetters.push(tokens.length > 0 ? tokens[0][0].toUpperCase() : "?");
    }
    const itemWord = card.items.length === 1 ? "item" : "items";
    return `${card.items.length} ${itemWord}: ${firstLetters.join(", ")}`;
}

function cloneCorrections(corrections: CardCorrections): CardCorrections {
    return JSON.parse(JSON.stringify(corrections)) as CardCorrections;
}

function ensureItemCorrections(corrections: CardCorrections, itemKey: string): ItemCorrections {
    if (corrections[itemKey] === undefined) {
        corrections[itemKey] = {
            acceptedWords: [],
            rejectedWords: [],
        };
    }
    return corrections[itemKey];
}

// One tap on a "not recognized" word: accept it as a wording for the chosen item.
export function acceptWordForItem(corrections: CardCorrections, itemKey: string, word: string): CardCorrections {
    const updated = cloneCorrections(corrections);
    const itemCorrections = ensureItemCorrections(updated, itemKey);
    const normalizedWord = splitIntoTokens(word).join("");
    if (!itemCorrections.acceptedWords.includes(normalizedWord)) {
        itemCorrections.acceptedWords.push(normalizedWord);
    }
    const stem = toWordForm(normalizedWord, -1).stem;
    const keptRejections: string[] = [];
    for (let rejectedIndex = 0; rejectedIndex < itemCorrections.rejectedWords.length; rejectedIndex++) {
        if (toWordForm(itemCorrections.rejectedWords[rejectedIndex], -1).stem !== stem) {
            keptRejections.push(itemCorrections.rejectedWords[rejectedIndex]);
        }
    }
    itemCorrections.rejectedWords = keptRejections;
    return updated;
}

// One tap on a tick: the words that matched this item no longer count for it.
export function rejectMatchForItem(corrections: CardCorrections, itemKey: string, matchedWords: string[]): CardCorrections {
    const updated = cloneCorrections(corrections);
    const itemCorrections = ensureItemCorrections(updated, itemKey);
    const rejectedStems = new Set<string>();
    for (let matchedIndex = 0; matchedIndex < matchedWords.length; matchedIndex++) {
        const matchedWord = matchedWords[matchedIndex];
        rejectedStems.add(toWordForm(matchedWord, -1).stem);
        if (!itemCorrections.rejectedWords.includes(matchedWord)) {
            itemCorrections.rejectedWords.push(matchedWord);
        }
    }
    const keptAccepted: string[] = [];
    for (let acceptedIndex = 0; acceptedIndex < itemCorrections.acceptedWords.length; acceptedIndex++) {
        if (!rejectedStems.has(toWordForm(itemCorrections.acceptedWords[acceptedIndex], -1).stem)) {
            keptAccepted.push(itemCorrections.acceptedWords[acceptedIndex]);
        }
    }
    itemCorrections.acceptedWords = keptAccepted;
    return updated;
}
