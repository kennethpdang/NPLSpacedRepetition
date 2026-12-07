import { MAXIMUM_CARDS_PER_REQUEST, MAXIMUM_REVIEWS_PER_REQUEST, type LearnerProfile, type ProgressChanges } from "../src/account/progressTypes.js";
import type { CardProgress, ReviewRecord } from "../src/storage/userDataStore.js";

// Checks the shape and size of progress sent by a browser before it is stored.
// Each person can only write their own rows, so this guards the database, not other people.

export const MAXIMUM_BODY_CHARACTERS = 4 * 1024 * 1024;
const MAXIMUM_CARD_ID_LENGTH = 500;
const MAXIMUM_CARD_PROGRESS_CHARACTERS = 100 * 1024;
const MAXIMUM_DETAIL_LENGTH = 10000;
const MAXIMUM_PROFILE_CHARACTERS = 2 * 1024 * 1024;
const GRADES = ["again", "hard", "good"];

export class InvalidProgressError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireRecord(value: unknown, description: string): Record<string, unknown> {
    if (!isRecord(value)) {
        throw new InvalidProgressError(`${description} must be an object.`);
    }
    return value;
}

function requireString(value: unknown, description: string, maximumLength: number): string {
    if (typeof value !== "string" || value.length > maximumLength) {
        throw new InvalidProgressError(`${description} must be text of at most ${maximumLength} characters.`);
    }
    return value;
}

function readProfile(value: unknown): LearnerProfile {
    const profile = requireRecord(value, "profile");
    if (JSON.stringify(profile).length > MAXIMUM_PROFILE_CHARACTERS) {
        throw new InvalidProgressError("profile is too large.");
    }
    const contentOverrides = requireRecord(profile.contentOverrides, "profile.contentOverrides");
    const overrideNames = Object.keys(contentOverrides);
    for (let nameIndex = 0; nameIndex < overrideNames.length; nameIndex++) {
        requireString(contentOverrides[overrideNames[nameIndex]], "profile.contentOverrides entry", MAXIMUM_PROFILE_CHARACTERS);
    }
    const confirmedTools = requireRecord(profile.confirmedTools, "profile.confirmedTools");
    const toolNames = Object.keys(confirmedTools);
    for (let toolIndex = 0; toolIndex < toolNames.length; toolIndex++) {
        if (typeof confirmedTools[toolNames[toolIndex]] !== "boolean") {
            throw new InvalidProgressError("profile.confirmedTools entries must be true or false.");
        }
    }
    return {
        settings: requireRecord(profile.settings, "profile.settings") as unknown as LearnerProfile["settings"],
        corrections: requireRecord(profile.corrections, "profile.corrections") as LearnerProfile["corrections"],
        contentOverrides: contentOverrides as Record<string, string>,
        confirmedTools: confirmedTools as Record<string, boolean>,
        lastRehearsalAt: requireString(profile.lastRehearsalAt, "profile.lastRehearsalAt", 100),
    };
}

function readCards(value: unknown): Record<string, CardProgress> {
    const cards = requireRecord(value, "cards");
    const cardIds = Object.keys(cards);
    if (cardIds.length > MAXIMUM_CARDS_PER_REQUEST) {
        throw new InvalidProgressError(`Send at most ${MAXIMUM_CARDS_PER_REQUEST} cards at a time.`);
    }
    const checkedCards: Record<string, CardProgress> = {};
    for (let cardIndex = 0; cardIndex < cardIds.length; cardIndex++) {
        const cardId = cardIds[cardIndex];
        if (cardId.length === 0 || cardId.length > MAXIMUM_CARD_ID_LENGTH) {
            throw new InvalidProgressError("A card id is empty or too long.");
        }
        const progress = requireRecord(cards[cardId], "card progress");
        if (JSON.stringify(progress).length > MAXIMUM_CARD_PROGRESS_CHARACTERS) {
            throw new InvalidProgressError("A card's progress is too large.");
        }
        checkedCards[cardId] = progress as unknown as CardProgress;
    }
    return checkedCards;
}

function readReview(value: unknown): ReviewRecord {
    const review = requireRecord(value, "review");
    const cardId = requireString(review.cardId, "review.cardId", MAXIMUM_CARD_ID_LENGTH);
    const reviewedAt = requireString(review.reviewedAt, "review.reviewedAt", 100);
    const reviewedTime = new Date(reviewedAt).getTime();
    if (cardId.length === 0 || Number.isNaN(reviewedTime)) {
        throw new InvalidProgressError("A review has no card or no valid time.");
    }
    if (typeof review.grade !== "string" || !GRADES.includes(review.grade)) {
        throw new InvalidProgressError("A review's grade must be again, hard or good.");
    }
    if (typeof review.hintUsed !== "boolean") {
        throw new InvalidProgressError("A review's hintUsed must be true or false.");
    }
    return {
        cardId: cardId,
        reviewedAt: new Date(reviewedTime).toISOString(),
        grade: review.grade as ReviewRecord["grade"],
        hintUsed: review.hintUsed,
        detail: requireString(review.detail, "review.detail", MAXIMUM_DETAIL_LENGTH),
    };
}

function readReviews(value: unknown): ReviewRecord[] {
    if (!Array.isArray(value)) {
        throw new InvalidProgressError("reviews must be a list.");
    }
    if (value.length > MAXIMUM_REVIEWS_PER_REQUEST) {
        throw new InvalidProgressError(`Send at most ${MAXIMUM_REVIEWS_PER_REQUEST} reviews at a time.`);
    }
    const reviews: ReviewRecord[] = [];
    for (let reviewIndex = 0; reviewIndex < value.length; reviewIndex++) {
        reviews.push(readReview(value[reviewIndex]));
    }
    return reviews;
}

export function readProgressChanges(body: unknown): ProgressChanges {
    const changes = requireRecord(body, "The request");
    const checkedChanges: ProgressChanges = {};
    if (changes.profile !== undefined) {
        checkedChanges.profile = readProfile(changes.profile);
    }
    if (changes.cards !== undefined) {
        checkedChanges.cards = readCards(changes.cards);
    }
    if (changes.reviews !== undefined) {
        checkedChanges.reviews = readReviews(changes.reviews);
    }
    return checkedChanges;
}
