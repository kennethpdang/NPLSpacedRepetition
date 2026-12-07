import type { CardProgress } from "../storage/userDataStore";
import { getRetrievability } from "./fsrsScheduler";

// Where a card stands from its progress alone: started, due, learned or strong.

export function isSameLocalDay(firstDate: Date, secondDate: Date): boolean {
    return firstDate.getFullYear() === secondDate.getFullYear()
        && firstDate.getMonth() === secondDate.getMonth()
        && firstDate.getDate() === secondDate.getDate();
}

function endOfLocalDay(now: Date): Date {
    const endOfDay = new Date(now.getTime());
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay;
}

export function isActiveCard(progress: CardProgress | undefined): boolean {
    return progress === undefined || (!progress.suspended && !progress.deleted);
}

export function isIntroduced(progress: CardProgress | undefined): boolean {
    return progress !== undefined && progress.fsrsCard !== null;
}

export function isDue(progress: CardProgress | undefined, now: Date): boolean {
    if (progress === undefined || progress.fsrsCard === null || !isActiveCard(progress)) {
        return false;
    }
    if (progress.pendingRelearn) {
        return true;
    }
    return new Date(progress.fsrsCard.due).getTime() <= endOfLocalDay(now).getTime();
}

// A card counts as learned once it has been answered without a pending Again.
export function isLearned(progress: CardProgress | undefined): boolean {
    return isIntroduced(progress) && progress !== undefined && !progress.pendingRelearn && progress.lastGrade !== "again";
}

export function isStrong(progress: CardProgress | undefined, now: Date, desiredRetention: number): boolean {
    if (progress === undefined || progress.fsrsCard === null || progress.pendingRelearn) {
        return false;
    }
    return getRetrievability(progress.fsrsCard, now, desiredRetention) >= desiredRetention;
}

export function riskOf(progress: CardProgress, now: Date, desiredRetention: number): number {
    if (progress.pendingRelearn || progress.fsrsCard === null) {
        return 1;
    }
    return 1 - getRetrievability(progress.fsrsCard, now, desiredRetention);
}
