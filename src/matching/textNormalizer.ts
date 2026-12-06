// Fixed, rule-based text handling shared by every matcher. No AI is involved.

const IGNORED_WORDS = new Set<string>([
    "a",
    "an",
    "the",
    "of",
    "and",
    "or",
    "to",
    "is",
    "are",
    "be",
    "as",
    "for",
    "in",
    "on",
    "at",
    "by",
    "with",
    "this",
    "that",
    "these",
    "those",
    "it",
]);

export const MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER = 5;

export interface WordForm {
    raw: string;
    stem: string;
    position: number;
}

export function splitIntoTokens(text: string): string[] {
    let normalized = text.toLowerCase();
    normalized = normalized.replace(/[‘’ʼ`]/g, "'");
    normalized = normalized.replace(/'/g, "");
    normalized = normalized.replace(/(\d),(?=\d{3})/g, "$1");
    normalized = normalized.replace(/[^a-z0-9]+/g, " ");
    const rawTokens = normalized.split(" ");
    const tokens: string[] = [];
    for (let tokenIndex = 0; tokenIndex < rawTokens.length; tokenIndex++) {
        if (rawTokens[tokenIndex].length > 0) {
            tokens.push(rawTokens[tokenIndex]);
        }
    }
    return tokens;
}

export function isIgnoredWord(word: string): boolean {
    return IGNORED_WORDS.has(word);
}

function containsDigit(word: string): boolean {
    return /\d/.test(word);
}

function isVowel(character: string): boolean {
    return "aeiou".includes(character);
}

function removeDoubledEnding(stem: string): string {
    if (stem.length < 3) {
        return stem;
    }
    const lastCharacter = stem[stem.length - 1];
    const secondToLastCharacter = stem[stem.length - 2];
    const keepsDoubleLetter = lastCharacter === "l" || lastCharacter === "s" || lastCharacter === "z";
    if (lastCharacter === secondToLastCharacter && !isVowel(lastCharacter) && !keepsDoubleLetter) {
        return stem.slice(0, -1);
    }
    return stem;
}

// Treats plural and verb endings as the same word: "examples" and "example",
// "baptized", "baptizing" and "baptize", "gathering" and "gather".
export function stemWord(word: string): string {
    if (containsDigit(word)) {
        return word;
    }
    let stem = word;
    if (stem.length > 4 && stem.endsWith("ies")) {
        stem = stem.slice(0, -3) + "y";
    } else if (stem.length > 3 && stem.endsWith("s") && !stem.endsWith("ss")) {
        stem = stem.slice(0, -1);
    }
    if (stem.length > 5 && stem.endsWith("ing")) {
        stem = removeDoubledEnding(stem.slice(0, -3));
    } else if (stem.length > 4 && stem.endsWith("ed")) {
        stem = removeDoubledEnding(stem.slice(0, -2));
    }
    if (stem.length > 3 && stem.endsWith("e")) {
        stem = stem.slice(0, -1);
    }
    return stem;
}

export function toWordForm(rawWord: string, position: number): WordForm {
    return {
        raw: rawWord,
        stem: stemWord(rawWord),
        position: position,
    };
}

// The words of a text that count for matching: every token except the ignored words.
// Each word keeps its position among all tokens so typed order can be checked.
export function toContentWords(text: string): WordForm[] {
    const tokens = splitIntoTokens(text);
    const contentWords: WordForm[] = [];
    for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex++) {
        if (!isIgnoredWord(tokens[tokenIndex])) {
            contentWords.push(toWordForm(tokens[tokenIndex], tokenIndex));
        }
    }
    return contentWords;
}

// A stable, punctuation-free form of a text, used as a key.
export function normalizeForKey(text: string): string {
    return splitIntoTokens(text).join(" ");
}

export function isWithinOneEdit(firstWord: string, secondWord: string): boolean {
    if (firstWord === secondWord) {
        return true;
    }
    const lengthDifference = Math.abs(firstWord.length - secondWord.length);
    if (lengthDifference > 1) {
        return false;
    }
    const shorterWord = firstWord.length <= secondWord.length ? firstWord : secondWord;
    const longerWord = firstWord.length <= secondWord.length ? secondWord : firstWord;
    let shorterIndex = 0;
    let longerIndex = 0;
    let differenceCount = 0;
    while (shorterIndex < shorterWord.length && longerIndex < longerWord.length) {
        if (shorterWord[shorterIndex] === longerWord[longerIndex]) {
            shorterIndex += 1;
            longerIndex += 1;
            continue;
        }
        differenceCount += 1;
        if (differenceCount > 1) {
            return false;
        }
        if (shorterWord.length === longerWord.length) {
            shorterIndex += 1;
        }
        longerIndex += 1;
    }
    const leftoverCharacters = (shorterWord.length - shorterIndex) + (longerWord.length - longerIndex);
    return differenceCount + leftoverCharacters <= 1;
}

// True when a typed word counts as the expected word: same word after removing plural and
// verb endings, or one wrong letter in an expected word of five letters or more.
export function wordsMatch(typedWord: WordForm, expectedWord: WordForm): boolean {
    if (typedWord.stem === expectedWord.stem || typedWord.raw === expectedWord.raw) {
        return true;
    }
    if (containsDigit(typedWord.raw) || containsDigit(expectedWord.raw)) {
        return false;
    }
    if (expectedWord.raw.length < MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER || typedWord.raw.length < MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER - 1) {
        return false;
    }
    if (isWithinOneEdit(typedWord.raw, expectedWord.raw)) {
        return true;
    }
    const stemsAreLongEnough = typedWord.stem.length >= 4 && expectedWord.stem.length >= 4;
    return stemsAreLongEnough && isWithinOneEdit(typedWord.stem, expectedWord.stem);
}
