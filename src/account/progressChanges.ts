import { normalizeUserData, type CardProgress, type ReviewRecord, type UserData } from "../storage/userDataStore";
import {
    MAXIMUM_CARDS_PER_REQUEST,
    MAXIMUM_REVIEWS_PER_REQUEST,
    type LearnerProfile,
    type ProgressChanges,
    type ProgressResponse,
} from "./progressTypes";

// Turns changes to the app's data into what is sent to the server, and back.
// The app never edits its data in place: a changed card is a new object, and a new answer is
// added to the end of a new history list. So comparing references finds exactly what changed.

export interface PendingUpload {
    // True when the changes hold everything and replace what the account has.
    replaceAll: boolean;
    changes: ProgressChanges;
}

export interface UploadRequest {
    method: "POST" | "PUT";
    changes: ProgressChanges;
}

export type ProgressDifference =
    | { kind: "none" }
    | { kind: "changes"; changes: ProgressChanges }
    | { kind: "replace" };

export function profileOf(userData: UserData): LearnerProfile {
    return {
        settings: userData.settings,
        corrections: userData.corrections,
        contentOverrides: userData.contentOverrides,
        confirmedTools: userData.confirmedTools,
        lastRehearsalAt: userData.lastRehearsalAt,
    };
}

export function changesForEverything(userData: UserData): ProgressChanges {
    return {
        profile: profileOf(userData),
        cards: { ...userData.cardProgress },
        reviews: userData.reviewHistory.slice(),
    };
}

export function userDataFromChanges(changes: ProgressChanges): UserData {
    const profile = changes.profile;
    return normalizeUserData({
        settings: profile === undefined ? undefined : profile.settings,
        corrections: profile === undefined ? undefined : profile.corrections,
        contentOverrides: profile === undefined ? undefined : profile.contentOverrides,
        confirmedTools: profile === undefined ? undefined : profile.confirmedTools,
        lastRehearsalAt: profile === undefined ? undefined : profile.lastRehearsalAt,
        cardProgress: changes.cards === undefined ? {} : changes.cards,
        reviewHistory: changes.reviews === undefined ? [] : changes.reviews,
    });
}

export function userDataFromResponse(response: ProgressResponse): UserData {
    return userDataFromChanges({
        profile: response.profile === null ? undefined : response.profile,
        cards: response.cards,
        reviews: response.reviews,
    });
}

export function hasAnyChanges(changes: ProgressChanges): boolean {
    return changes.profile !== undefined
        || (changes.cards !== undefined && Object.keys(changes.cards).length > 0)
        || (changes.reviews !== undefined && changes.reviews.length > 0);
}

function hasProfileChanged(previous: UserData, current: UserData): boolean {
    return previous.settings !== current.settings
        || previous.corrections !== current.corrections
        || previous.contentOverrides !== current.contentOverrides
        || previous.confirmedTools !== current.confirmedTools
        || previous.lastRehearsalAt !== current.lastRehearsalAt;
}

// What changed between two states of the same account. Removing a card or rewriting the
// history (restore, start over, bringing in earlier progress) means replacing everything.
export function findProgressDifference(previous: UserData, current: UserData): ProgressDifference {
    if (previous === current) {
        return { kind: "none" };
    }
    const previousReviews = previous.reviewHistory;
    const currentReviews = current.reviewHistory;
    if (currentReviews.length < previousReviews.length) {
        return { kind: "replace" };
    }
    if (currentReviews !== previousReviews) {
        for (let reviewIndex = 0; reviewIndex < previousReviews.length; reviewIndex++) {
            if (currentReviews[reviewIndex] !== previousReviews[reviewIndex]) {
                return { kind: "replace" };
            }
        }
    }
    const previousCardIds = Object.keys(previous.cardProgress);
    for (let cardIndex = 0; cardIndex < previousCardIds.length; cardIndex++) {
        if (current.cardProgress[previousCardIds[cardIndex]] === undefined) {
            return { kind: "replace" };
        }
    }

    const changes: ProgressChanges = {};
    const changedCards: Record<string, CardProgress> = {};
    let changedCardCount = 0;
    const currentCardIds = Object.keys(current.cardProgress);
    for (let cardIndex = 0; cardIndex < currentCardIds.length; cardIndex++) {
        const cardId = currentCardIds[cardIndex];
        if (current.cardProgress[cardId] !== previous.cardProgress[cardId]) {
            changedCards[cardId] = current.cardProgress[cardId];
            changedCardCount += 1;
        }
    }
    if (changedCardCount > 0) {
        changes.cards = changedCards;
    }
    if (currentReviews.length > previousReviews.length) {
        changes.reviews = currentReviews.slice(previousReviews.length);
    }
    if (hasProfileChanged(previous, current)) {
        changes.profile = profileOf(current);
    }
    if (!hasAnyChanges(changes)) {
        return { kind: "none" };
    }
    return { kind: "changes", changes: changes };
}

// Later changes win: the newer profile, the newer state of each card, and every answer.
export function mergeProgressChanges(older: ProgressChanges, newer: ProgressChanges): ProgressChanges {
    const merged: ProgressChanges = {};
    if (newer.profile !== undefined) {
        merged.profile = newer.profile;
    } else if (older.profile !== undefined) {
        merged.profile = older.profile;
    }
    if (older.cards !== undefined || newer.cards !== undefined) {
        merged.cards = {
            ...(older.cards === undefined ? {} : older.cards),
            ...(newer.cards === undefined ? {} : newer.cards),
        };
    }
    if (older.reviews !== undefined || newer.reviews !== undefined) {
        merged.reviews = (older.reviews === undefined ? [] : older.reviews).concat(newer.reviews === undefined ? [] : newer.reviews);
    }
    return merged;
}

export function combinePendingUploads(older: PendingUpload | null, newer: PendingUpload | null): PendingUpload | null {
    if (older === null) {
        return newer;
    }
    if (newer === null) {
        return older;
    }
    if (newer.replaceAll) {
        return newer;
    }
    return {
        replaceAll: older.replaceAll,
        changes: mergeProgressChanges(older.changes, newer.changes),
    };
}

function reviewKey(review: ReviewRecord): string {
    const reviewedTime = new Date(review.reviewedAt).getTime();
    return `${review.cardId}\n${Number.isNaN(reviewedTime) ? review.reviewedAt : reviewedTime}`;
}

// Every answer from both lists, each once, oldest first.
export function combineReviewLists(firstReviews: ReviewRecord[], secondReviews: ReviewRecord[]): ReviewRecord[] {
    const seenKeys = new Set<string>();
    const combined: ReviewRecord[] = [];
    const allReviews = firstReviews.concat(secondReviews);
    for (let reviewIndex = 0; reviewIndex < allReviews.length; reviewIndex++) {
        const key = reviewKey(allReviews[reviewIndex]);
        if (!seenKeys.has(key)) {
            seenKeys.add(key);
            combined.push(allReviews[reviewIndex]);
        }
    }
    combined.sort((firstReview, secondReview) => {
        return new Date(firstReview.reviewedAt).getTime() - new Date(secondReview.reviewedAt).getTime();
    });
    return combined;
}

// The account's data with changes that were not saved yet laid over it.
export function applyPendingUpload(userData: UserData, upload: PendingUpload): UserData {
    if (upload.replaceAll) {
        return userDataFromChanges(upload.changes);
    }
    const changes = upload.changes;
    const profile = changes.profile;
    return {
        ...userData,
        settings: profile === undefined ? userData.settings : profile.settings,
        corrections: profile === undefined ? userData.corrections : profile.corrections,
        contentOverrides: profile === undefined ? userData.contentOverrides : profile.contentOverrides,
        confirmedTools: profile === undefined ? userData.confirmedTools : profile.confirmedTools,
        lastRehearsalAt: profile === undefined ? userData.lastRehearsalAt : profile.lastRehearsalAt,
        cardProgress: changes.cards === undefined ? userData.cardProgress : { ...userData.cardProgress, ...changes.cards },
        reviewHistory: changes.reviews === undefined ? userData.reviewHistory : combineReviewLists(userData.reviewHistory, changes.reviews),
    };
}

// Splits an upload into requests small enough for the server. A replacement starts with a PUT,
// which clears the account; the rest are POSTs that add to it.
export function planUploadRequests(upload: PendingUpload): UploadRequest[] {
    const changes = upload.changes;
    const cardIds = changes.cards === undefined ? [] : Object.keys(changes.cards);
    const reviews = changes.reviews === undefined ? [] : changes.reviews;
    const requests: UploadRequest[] = [];
    let cardStart = 0;
    let reviewStart = 0;
    do {
        const isFirstRequest = requests.length === 0;
        const requestChanges: ProgressChanges = {};
        if (isFirstRequest && changes.profile !== undefined) {
            requestChanges.profile = changes.profile;
        }
        const cardSlice = cardIds.slice(cardStart, cardStart + MAXIMUM_CARDS_PER_REQUEST);
        if (cardSlice.length > 0 && changes.cards !== undefined) {
            const requestCards: Record<string, CardProgress> = {};
            for (let cardIndex = 0; cardIndex < cardSlice.length; cardIndex++) {
                requestCards[cardSlice[cardIndex]] = changes.cards[cardSlice[cardIndex]];
            }
            requestChanges.cards = requestCards;
        }
        const reviewSlice = reviews.slice(reviewStart, reviewStart + MAXIMUM_REVIEWS_PER_REQUEST);
        if (reviewSlice.length > 0) {
            requestChanges.reviews = reviewSlice;
        }
        requests.push({
            method: isFirstRequest && upload.replaceAll ? "PUT" : "POST",
            changes: requestChanges,
        });
        cardStart += MAXIMUM_CARDS_PER_REQUEST;
        reviewStart += MAXIMUM_REVIEWS_PER_REQUEST;
    } while (cardStart < cardIds.length || reviewStart < reviews.length);
    return requests;
}
