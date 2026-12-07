import type { FactsCard } from "../cards/cardTypes";
import { chooseHiddenWordIndexes } from "../cards/clozeHiding";
import type { Grade } from "../scheduling/gradeTypes";
import { clozeWordMatches, splitWordParts } from "./clozeMatcher";
import { gradeByMistakes } from "./mistakeGrading";
import { normalizeForKey } from "./textNormalizer";

export interface FactChoicesResult {
    factCorrect: boolean[];
    correctCount: number;
    totalCount: number;
    grade: Grade;
}

// A facts card to choose: each fact is right when the answer chosen for it is its own. Each fact counts once.
export function gradeFactChoices(card: FactsCard, chosenAnswers: Array<string | null>): FactChoicesResult {
    const factCorrect: boolean[] = [];
    let correctCount = 0;
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        const chosenAnswer = factIndex < chosenAnswers.length ? chosenAnswers[factIndex] : null;
        const isCorrect = chosenAnswer !== null && normalizeForKey(chosenAnswer) === normalizeForKey(card.facts[factIndex].item.officialText);
        factCorrect.push(isCorrect);
        if (isCorrect) {
            correctCount += 1;
        }
    }
    return {
        factCorrect: factCorrect,
        correctCount: correctCount,
        totalCount: card.facts.length,
        grade: gradeByMistakes(card.facts.length - correctCount, card.facts.length),
    };
}

// One missing word of a typed facts card: the fact it is in, and its place among the answer's words.
export interface FactBlank {
    factIndex: number;
    wordIndex: number;
}

// The missing words of a typed facts card at a level, fact by fact and in reading order. Each answer
// hides the same share of its words as a fill-in text at that level, and at least one.
export function listFactBlanks(card: FactsCard, hiddenShare: number): FactBlank[] {
    const blanks: FactBlank[] = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        const fact = card.facts[factIndex];
        const hiddenWordIndexes = chooseHiddenWordIndexes(fact.hidingOrder, hiddenShare);
        for (let wordIndex = 0; wordIndex < fact.words.length; wordIndex++) {
            if (hiddenWordIndexes.has(wordIndex)) {
                blanks.push({ factIndex: factIndex, wordIndex: wordIndex });
            }
        }
    }
    return blanks;
}

export interface FactBlanksResult {
    blankCorrect: boolean[];
    correctCount: number;
    totalCount: number;
    grade: Grade;
}

// A typed facts card is graded like a fill-in text: each blank is one part.
export function gradeFactBlanks(card: FactsCard, blanks: FactBlank[], typedWords: string[]): FactBlanksResult {
    const blankCorrect: boolean[] = [];
    let correctCount = 0;
    for (let blankIndex = 0; blankIndex < blanks.length; blankIndex++) {
        const blank = blanks[blankIndex];
        const expectedWord = splitWordParts(card.facts[blank.factIndex].words[blank.wordIndex]).core;
        const typedWord = blankIndex < typedWords.length ? typedWords[blankIndex] : "";
        const isCorrect = clozeWordMatches(typedWord, expectedWord);
        blankCorrect.push(isCorrect);
        if (isCorrect) {
            correctCount += 1;
        }
    }
    return {
        blankCorrect: blankCorrect,
        correctCount: correctCount,
        totalCount: blanks.length,
        grade: gradeByMistakes(blanks.length - correctCount, blanks.length),
    };
}
