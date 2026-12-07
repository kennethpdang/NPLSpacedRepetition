import { hasSortedItems, type StudyCard } from "../cards/cardTypes";
import type { Grade } from "./gradeTypes";

// Order, groups, cloze cards, drawings with details and typed facts cards get harder as they get stronger.
// Each card keeps a level: Good raises it by one, Hard keeps it, and Again lowers it by one.

// The share of a cloze card's words hidden at each level. Every level hides the words
// of the level before it and some more, until the whole text is typed from memory.
export const CLOZE_HIDDEN_SHARES = [0.25, 0.4, 0.55, 0.7, 0.85, 1];

// At most this many items from other lists are mixed into an order or groups card.
export const MAXIMUM_DISTRACTORS = 3;

export function hiddenShareFor(level: number): number {
    const levelIndex = Math.max(0, Math.min(CLOZE_HIDDEN_SHARES.length - 1, level));
    return CLOZE_HIDDEN_SHARES[levelIndex];
}

export function distractorCountFor(level: number, candidateCount: number): number {
    return Math.max(0, Math.min(level, MAXIMUM_DISTRACTORS, candidateCount));
}

// True for the cards whose level hides more of their words: fill-in texts and typed facts cards.
export function hidesMoreWords(card: StudyCard): boolean {
    return card.kind === "cloze" || (card.kind === "facts" && card.typed);
}

export function maximumLevelOf(card: StudyCard): number {
    if (hidesMoreWords(card)) {
        return CLOZE_HIDDEN_SHARES.length - 1;
    }
    if (hasSortedItems(card)) {
        return Math.min(MAXIMUM_DISTRACTORS, card.distractorCandidates.length);
    }
    return 0;
}

export function nextExerciseLevel(currentLevel: number, grade: Grade, maximumLevel: number): number {
    if (grade === "good") {
        return Math.min(maximumLevel, currentLevel + 1);
    }
    if (grade === "again") {
        return Math.max(0, Math.min(maximumLevel, currentLevel - 1));
    }
    return Math.max(0, Math.min(maximumLevel, currentLevel));
}

function describeDistractors(count: number): string {
    if (count === 0) {
        return "no items from other lists";
    }
    if (count === 1) {
        return "1 item from another list";
    }
    return `${count} items from other lists`;
}

// The line shown under the grade that says how the card changes next time.
export function describeLevelChange(card: StudyCard, levelBefore: number, levelAfter: number): string {
    if (hidesMoreWords(card)) {
        const shareBefore = hiddenShareFor(levelBefore);
        const shareAfter = hiddenShareFor(levelAfter);
        if (shareAfter > shareBefore) {
            return shareAfter >= 1 ? "Next time every word is hidden." : `Next time ${Math.round(shareAfter * 100)}% of the words are hidden.`;
        }
        if (shareAfter < shareBefore) {
            return `Next time fewer words are hidden (${Math.round(shareAfter * 100)}%).`;
        }
        return shareAfter >= 1 ? "Every word stays hidden." : "Next time the same words are hidden.";
    }
    if (hasSortedItems(card)) {
        const countBefore = distractorCountFor(levelBefore, card.distractorCandidates.length);
        const countAfter = distractorCountFor(levelAfter, card.distractorCandidates.length);
        if (countAfter !== countBefore) {
            return `Next time ${describeDistractors(countAfter)} ${countAfter === 1 ? "is" : "are"} mixed in.`;
        }
    }
    return "";
}
