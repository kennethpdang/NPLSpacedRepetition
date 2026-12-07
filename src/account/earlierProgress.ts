import { loadUserData, STORAGE_KEY, type CardProgress, type UserData } from "../storage/userDataStore";
import { combineReviewLists } from "./progressChanges";

// Before accounts, progress was kept only in the browser. After signing in, the app offers to add
// that earlier progress to the account once. It stays in the browser either way.

const EARLIER_PROGRESS_STATUS_KEY = "npl-trainer-earlier-progress";

interface EarlierProgressStatus {
    // The account it was added to, or "" while it has not been added.
    addedToUserId: string;
    declinedByUserIds: string[];
}

export interface EarlierProgressSummary {
    answerCount: number;
    cardCount: number;
}

function readStatus(): EarlierProgressStatus {
    try {
        const storedText = window.localStorage.getItem(EARLIER_PROGRESS_STATUS_KEY);
        if (storedText !== null) {
            const parsed = JSON.parse(storedText) as Partial<EarlierProgressStatus>;
            return {
                addedToUserId: typeof parsed.addedToUserId === "string" ? parsed.addedToUserId : "",
                declinedByUserIds: Array.isArray(parsed.declinedByUserIds) ? parsed.declinedByUserIds : [],
            };
        }
    } catch {
        // Unreadable status: treat the earlier progress as not added yet.
    }
    return {
        addedToUserId: "",
        declinedByUserIds: [],
    };
}

function writeStatus(status: EarlierProgressStatus): void {
    try {
        window.localStorage.setItem(EARLIER_PROGRESS_STATUS_KEY, JSON.stringify(status));
    } catch {
        // Storage can be full or blocked; the offer may then come back next time.
    }
}

export function hasAnyProgress(userData: UserData): boolean {
    return userData.reviewHistory.length > 0
        || Object.keys(userData.cardProgress).length > 0
        || Object.keys(userData.contentOverrides).length > 0;
}

// This browser's progress from before accounts, or null when there is none or it was already added.
export function readEarlierProgress(): UserData | null {
    try {
        if (window.localStorage.getItem(STORAGE_KEY) === null) {
            return null;
        }
    } catch {
        return null;
    }
    if (readStatus().addedToUserId.length > 0) {
        return null;
    }
    const earlierData = loadUserData();
    return hasAnyProgress(earlierData) ? earlierData : null;
}

export function summarizeProgress(userData: UserData): EarlierProgressSummary {
    let cardCount = 0;
    const cardIds = Object.keys(userData.cardProgress);
    for (let cardIndex = 0; cardIndex < cardIds.length; cardIndex++) {
        if (userData.cardProgress[cardIds[cardIndex]].fsrsCard !== null) {
            cardCount += 1;
        }
    }
    return {
        answerCount: userData.reviewHistory.length,
        cardCount: cardCount,
    };
}

function countText(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

// Such as "120 answers on 14 cards".
export function describeSummary(summary: EarlierProgressSummary): string {
    return `${countText(summary.answerCount, "answer")} on ${countText(summary.cardCount, "card")}`;
}

export function isEarlierProgressDeclined(userId: string): boolean {
    return readStatus().declinedByUserIds.includes(userId);
}

export function markEarlierProgressAdded(userId: string): void {
    const status = readStatus();
    status.addedToUserId = userId;
    writeStatus(status);
}

// After an account is deleted, its earlier progress can be offered to the next account again.
export function releaseEarlierProgress(userId: string): void {
    const status = readStatus();
    if (status.addedToUserId === userId) {
        status.addedToUserId = "";
        writeStatus(status);
    }
}

export function markEarlierProgressDeclined(userId: string): void {
    const status = readStatus();
    if (!status.declinedByUserIds.includes(userId)) {
        status.declinedByUserIds.push(userId);
    }
    writeStatus(status);
}

function lastReviewTimeOf(progress: CardProgress): number {
    const lastReview = progress.fsrsCard === null ? "" : progress.fsrsCard.last_review;
    const reviewTime = new Date(lastReview.length > 0 ? lastReview : progress.firstStudiedAt).getTime();
    return Number.isNaN(reviewTime) ? 0 : reviewTime;
}

function laterTimestamp(firstTimestamp: string, secondTimestamp: string): string {
    const firstTime = new Date(firstTimestamp).getTime();
    const secondTime = new Date(secondTimestamp).getTime();
    if (Number.isNaN(secondTime)) {
        return firstTimestamp;
    }
    if (Number.isNaN(firstTime) || secondTime > firstTime) {
        return secondTimestamp;
    }
    return firstTimestamp;
}

// Adds earlier progress to an account without losing anything: answers from both are kept, and
// each card keeps whichever side reviewed it last. The account's settings stay, unless the account
// has no progress yet, in which case the earlier settings come along too.
export function combineProgress(accountData: UserData, earlierData: UserData): UserData {
    const cardProgress: Record<string, CardProgress> = { ...accountData.cardProgress };
    const earlierCardIds = Object.keys(earlierData.cardProgress);
    for (let cardIndex = 0; cardIndex < earlierCardIds.length; cardIndex++) {
        const cardId = earlierCardIds[cardIndex];
        const accountProgress = accountData.cardProgress[cardId];
        const earlierProgress = earlierData.cardProgress[cardId];
        if (accountProgress === undefined || lastReviewTimeOf(earlierProgress) > lastReviewTimeOf(accountProgress)) {
            cardProgress[cardId] = earlierProgress;
        }
    }

    const confirmedTools: Record<string, boolean> = { ...accountData.confirmedTools };
    const earlierToolNames = Object.keys(earlierData.confirmedTools);
    for (let toolIndex = 0; toolIndex < earlierToolNames.length; toolIndex++) {
        const toolName = earlierToolNames[toolIndex];
        confirmedTools[toolName] = confirmedTools[toolName] === true || earlierData.confirmedTools[toolName] === true;
    }

    return {
        ...accountData,
        settings: hasAnyProgress(accountData) ? accountData.settings : earlierData.settings,
        cardProgress: cardProgress,
        reviewHistory: combineReviewLists(accountData.reviewHistory, earlierData.reviewHistory),
        corrections: { ...earlierData.corrections, ...accountData.corrections },
        contentOverrides: { ...earlierData.contentOverrides, ...accountData.contentOverrides },
        confirmedTools: confirmedTools,
        lastRehearsalAt: laterTimestamp(accountData.lastRehearsalAt, earlierData.lastRehearsalAt),
    };
}
