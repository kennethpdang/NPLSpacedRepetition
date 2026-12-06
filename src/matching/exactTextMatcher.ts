import type { Grade } from "../scheduling/gradeTypes";

export const GOOD_SHARE_OF_WORDS = 0.95;
export const HARD_SHARE_OF_WORDS = 0.85;
export const MAXIMUM_WORDS_PER_EXACT_CARD = 25;
export const SPLIT_THRESHOLD_WORDS = 30;

export function splitPassageWords(text: string): string[] {
    const pieces = text.split(/\s+/);
    const words: string[] = [];
    for (let pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
        if (pieces[pieceIndex].length > 0) {
            words.push(pieces[pieceIndex]);
        }
    }
    return words;
}

// The letter typed for a word: its first letter or digit. Words with none are shown for free.
export function firstLetterOf(word: string): string {
    const lettersOnly = word.toLowerCase().replace(/[^a-z0-9]/g, "");
    return lettersOnly.length > 0 ? lettersOnly[0] : "";
}

export function gradeExactText(correctWordCount: number, totalWordCount: number): Grade {
    if (totalWordCount === 0) {
        return "good";
    }
    const shareCorrect = correctWordCount / totalWordCount;
    if (shareCorrect >= GOOD_SHARE_OF_WORDS) {
        return "good";
    }
    if (shareCorrect >= HARD_SHARE_OF_WORDS) {
        return "hard";
    }
    return "again";
}

function chunkWords(words: string[]): string[] {
    const chunks: string[] = [];
    const chunkCount = Math.ceil(words.length / MAXIMUM_WORDS_PER_EXACT_CARD);
    const wordsPerChunk = Math.ceil(words.length / chunkCount);
    for (let startIndex = 0; startIndex < words.length; startIndex += wordsPerChunk) {
        chunks.push(words.slice(startIndex, startIndex + wordsPerChunk).join(" "));
    }
    return chunks;
}

// Keeps each exact-text card to about 25 words: long lines are split by sentence,
// and a sentence that is still too long is split into even chunks.
export function splitLongSegment(segmentText: string): string[] {
    const words = splitPassageWords(segmentText);
    if (words.length <= SPLIT_THRESHOLD_WORDS) {
        return [segmentText.trim()];
    }
    const sentences = segmentText.match(/[^.!?;:]+[.!?;:]*["”']?\s*/g);
    if (sentences === null || sentences.length <= 1) {
        return chunkWords(words);
    }
    const segments: string[] = [];
    let currentWords: string[] = [];
    for (let sentenceIndex = 0; sentenceIndex < sentences.length; sentenceIndex++) {
        const sentenceWords = splitPassageWords(sentences[sentenceIndex]);
        if (currentWords.length > 0 && currentWords.length + sentenceWords.length > MAXIMUM_WORDS_PER_EXACT_CARD) {
            segments.push(currentWords.join(" "));
            currentWords = [];
        }
        if (sentenceWords.length > SPLIT_THRESHOLD_WORDS) {
            const chunks = chunkWords(sentenceWords);
            for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
                segments.push(chunks[chunkIndex]);
            }
        } else {
            for (let wordIndex = 0; wordIndex < sentenceWords.length; wordIndex++) {
                currentWords.push(sentenceWords[wordIndex]);
            }
        }
    }
    if (currentWords.length > 0) {
        segments.push(currentWords.join(" "));
    }
    return segments;
}
