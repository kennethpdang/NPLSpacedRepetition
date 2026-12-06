import { firstLetterOf } from "./exactTextMatcher";
import { isWithinOneEdit, MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER, splitIntoTokens } from "./textNormalizer";

export interface WordParts {
    leading: string;
    core: string;
    trailing: string;
}

// Splits "kingdom," into "kingdom" and ",", so punctuation stays visible next to a blank.
export function splitWordParts(word: string): WordParts {
    const match = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(word);
    if (match === null) {
        return {
            leading: "",
            core: word,
            trailing: "",
        };
    }
    return {
        leading: match[1],
        core: match[2],
        trailing: match[3],
    };
}

// Words with no letter or digit (a lone dash, say) are never turned into blanks.
export function isHideableWord(word: string): boolean {
    return firstLetterOf(word).length > 0;
}

function toWordKey(text: string): string {
    return splitIntoTokens(text).join("");
}

// A blank is right when the typed word is the hidden word, ignoring capitals and punctuation.
// One wrong, missing or extra letter is allowed in words of five letters or more. Numbers must match exactly.
export function clozeWordMatches(typedText: string, expectedWord: string): boolean {
    const typedKey = toWordKey(typedText);
    const expectedKey = toWordKey(expectedWord);
    if (typedKey === expectedKey) {
        return true;
    }
    if (typedKey.length === 0 || /\d/.test(typedKey) || /\d/.test(expectedKey)) {
        return false;
    }
    if (expectedKey.length < MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER || typedKey.length < MINIMUM_LENGTH_FOR_ONE_WRONG_LETTER - 1) {
        return false;
    }
    return isWithinOneEdit(typedKey, expectedKey);
}
