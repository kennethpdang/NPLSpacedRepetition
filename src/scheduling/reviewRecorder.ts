import type { CardProgress, UserData } from "../storage/userDataStore";
import { createEmptyProgress } from "../storage/userDataStore";
import { applyGrade } from "./fsrsScheduler";
import type { Grade } from "./gradeTypes";

export const SPLIT_SUGGESTION_FAIL_COUNT = 4;

export interface ItemOutcome {
    itemKey: string;
    recalled: boolean;
}

export interface ReviewOutcome {
    cardId: string;
    grade: Grade;
    hintUsed: boolean;
    detail: string;
    itemOutcomes: ItemOutcome[];
    exerciseLevelAfter?: number;
}

function copyProgress(progress: CardProgress | undefined): CardProgress {
    if (progress === undefined) {
        return createEmptyProgress();
    }
    return {
        ...progress,
        itemSeenCounts: { ...progress.itemSeenCounts },
        itemMissCounts: { ...progress.itemMissCounts },
    };
}

// Saves one automatic grade: FSRS schedules the card, and a card graded Again stays
// pending so it comes back in the same session until it is graded Good or Hard.
export function recordReview(userData: UserData, outcome: ReviewOutcome, reviewedAt: Date): UserData {
    const progress = copyProgress(userData.cardProgress[outcome.cardId]);
    progress.fsrsCard = applyGrade(progress.fsrsCard, outcome.grade, reviewedAt, userData.settings.desiredRetention);
    if (progress.firstStudiedAt.length === 0) {
        progress.firstStudiedAt = reviewedAt.toISOString();
    }
    progress.lastGrade = outcome.grade;
    if (outcome.grade === "again") {
        progress.failCount += 1;
        progress.pendingRelearn = true;
    } else {
        progress.pendingRelearn = false;
    }
    if (outcome.exerciseLevelAfter !== undefined) {
        progress.exerciseLevel = outcome.exerciseLevelAfter;
    }
    for (let itemIndex = 0; itemIndex < outcome.itemOutcomes.length; itemIndex++) {
        const itemOutcome = outcome.itemOutcomes[itemIndex];
        const seenSoFar = progress.itemSeenCounts[itemOutcome.itemKey] === undefined ? 0 : progress.itemSeenCounts[itemOutcome.itemKey];
        progress.itemSeenCounts[itemOutcome.itemKey] = seenSoFar + 1;
        if (!itemOutcome.recalled) {
            const missedSoFar = progress.itemMissCounts[itemOutcome.itemKey] === undefined ? 0 : progress.itemMissCounts[itemOutcome.itemKey];
            progress.itemMissCounts[itemOutcome.itemKey] = missedSoFar + 1;
        }
    }

    const updatedProgress: Record<string, CardProgress> = { ...userData.cardProgress };
    updatedProgress[outcome.cardId] = progress;
    return {
        ...userData,
        cardProgress: updatedProgress,
        reviewHistory: userData.reviewHistory.concat([
            {
                cardId: outcome.cardId,
                reviewedAt: reviewedAt.toISOString(),
                grade: outcome.grade,
                hintUsed: outcome.hintUsed,
                detail: outcome.detail,
            },
        ]),
    };
}

export function updateCardFlags(userData: UserData, cardId: string, changes: Partial<Pick<CardProgress, "suspended" | "deleted">>): UserData {
    const progress = copyProgress(userData.cardProgress[cardId]);
    if (changes.suspended !== undefined) {
        progress.suspended = changes.suspended;
    }
    if (changes.deleted !== undefined) {
        progress.deleted = changes.deleted;
    }
    const updatedProgress: Record<string, CardProgress> = { ...userData.cardProgress };
    updatedProgress[cardId] = progress;
    return {
        ...userData,
        cardProgress: updatedProgress,
    };
}

export function needsSplitSuggestion(progress: CardProgress | undefined): boolean {
    return progress !== undefined && progress.failCount >= SPLIT_SUGGESTION_FAIL_COUNT;
}
