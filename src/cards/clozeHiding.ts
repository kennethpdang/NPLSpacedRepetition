import { isHideableWord } from "../matching/clozeMatcher";
import { isIgnoredWord, splitIntoTokens } from "../matching/textNormalizer";
import { hashToNumber } from "./cardIdentity";

interface RankedWord {
    wordIndex: number;
    rank: number;
}

function isMinorWord(word: string): boolean {
    const tokens = splitIntoTokens(word);
    for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex++) {
        if (!isIgnoredWord(tokens[tokenIndex])) {
            return false;
        }
    }
    return tokens.length > 0;
}

function sortByRank(rankedWords: RankedWord[]): number[] {
    rankedWords.sort((firstWord, secondWord) => {
        return firstWord.rank - secondWord.rank;
    });
    const wordIndexes: number[] = [];
    for (let rankIndex = 0; rankIndex < rankedWords.length; rankIndex++) {
        wordIndexes.push(rankedWords[rankIndex].wordIndex);
    }
    return wordIndexes;
}

// The order in which a cloze card's words become blanks: the words that carry meaning first,
// then small words such as "the" and "of". The order is fixed by the text itself, so the
// same words are hidden at the same level, and each level hides more than the one before.
export function buildHidingOrder(words: string[], seedText: string): number[] {
    const meaningWords: RankedWord[] = [];
    const minorWords: RankedWord[] = [];
    for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        const word = words[wordIndex];
        if (!isHideableWord(word)) {
            continue;
        }
        const rankedWord: RankedWord = {
            wordIndex: wordIndex,
            rank: hashToNumber(`${seedText}#${wordIndex}`),
        };
        if (isMinorWord(word)) {
            minorWords.push(rankedWord);
        } else {
            meaningWords.push(rankedWord);
        }
    }
    return sortByRank(meaningWords).concat(sortByRank(minorWords));
}

// The word positions hidden for a given share of the text, at least one.
export function chooseHiddenWordIndexes(hidingOrder: number[], hiddenShare: number): Set<number> {
    if (hidingOrder.length === 0) {
        return new Set<number>();
    }
    const hiddenCount = Math.max(1, Math.min(hidingOrder.length, Math.round(hiddenShare * hidingOrder.length)));
    return new Set<number>(hidingOrder.slice(0, hiddenCount));
}
