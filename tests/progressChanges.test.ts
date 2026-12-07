import { describe, expect, it } from "vitest";
import {
    applyPendingUpload,
    changesForEverything,
    combinePendingUploads,
    combineReviewLists,
    findProgressDifference,
    planUploadRequests,
    userDataFromResponse,
    type PendingUpload,
} from "../src/account/progressChanges";
import { MAXIMUM_CARDS_PER_REQUEST, MAXIMUM_REVIEWS_PER_REQUEST } from "../src/account/progressTypes";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { createEmptyProgress, createEmptyUserData, type CardProgress, type ReviewRecord, type UserData } from "../src/storage/userDataStore";

function reviewAt(cardId: string, reviewedAt: string): ReviewRecord {
    return {
        cardId: cardId,
        reviewedAt: reviewedAt,
        grade: "good",
        hintUsed: false,
        detail: "",
    };
}

function answerCard(userData: UserData, cardId: string, reviewedAt: string): UserData {
    return recordReview(userData, {
        cardId: cardId,
        grade: "good",
        hintUsed: false,
        detail: "",
        itemOutcomes: [],
    }, new Date(reviewedAt));
}

function manyCards(cardCount: number): Record<string, CardProgress> {
    const cards: Record<string, CardProgress> = {};
    for (let cardIndex = 0; cardIndex < cardCount; cardIndex++) {
        cards[`card-${cardIndex}`] = createEmptyProgress();
    }
    return cards;
}

function manyReviews(reviewCount: number): ReviewRecord[] {
    const reviews: ReviewRecord[] = [];
    for (let reviewIndex = 0; reviewIndex < reviewCount; reviewIndex++) {
        reviews.push(reviewAt("card", new Date(Date.UTC(2026, 0, 1) + reviewIndex * 1000).toISOString()));
    }
    return reviews;
}

describe("findProgressDifference", () => {
    it("finds nothing when the data is the same object", () => {
        const userData = createEmptyUserData();
        expect(findProgressDifference(userData, userData)).toEqual({ kind: "none" });
    });

    it("sends only the answered card and its new answer", () => {
        const before = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const after = answerCard(before, "second-card", "2026-12-01T10:01:00Z");
        const difference = findProgressDifference(before, after);
        expect(difference.kind).toBe("changes");
        if (difference.kind !== "changes") {
            return;
        }
        expect(Object.keys(difference.changes.cards ?? {})).toEqual(["second-card"]);
        expect(difference.changes.reviews).toEqual([after.reviewHistory[1]]);
        expect(difference.changes.profile).toBeUndefined();
    });

    it("sends the profile when a setting changes", () => {
        const before = createEmptyUserData();
        const after = { ...before, settings: { ...before.settings, newCardsPerDay: 9 } };
        const difference = findProgressDifference(before, after);
        expect(difference.kind).toBe("changes");
        if (difference.kind === "changes") {
            expect(difference.changes.profile?.settings.newCardsPerDay).toBe(9);
            expect(difference.changes.cards).toBeUndefined();
            expect(difference.changes.reviews).toBeUndefined();
        }
    });

    it("replaces everything when the history is cleared or rewritten", () => {
        const answered = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const cleared = { ...createEmptyUserData(), settings: answered.settings };
        expect(findProgressDifference(answered, cleared)).toEqual({ kind: "replace" });

        const rewritten = { ...answered, reviewHistory: [reviewAt("other-card", "2026-11-01T10:00:00Z"), answered.reviewHistory[0]] };
        expect(findProgressDifference(answered, rewritten)).toEqual({ kind: "replace" });
    });

    it("replaces everything when a card disappears", () => {
        const answered = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const withoutCard = { ...answered, cardProgress: {} };
        expect(findProgressDifference(answered, withoutCard)).toEqual({ kind: "replace" });
    });
});

describe("combining unsaved changes", () => {
    it("keeps the newer state of a card and every answer", () => {
        const older: PendingUpload = {
            replaceAll: false,
            changes: { cards: { first: createEmptyProgress() }, reviews: [reviewAt("first", "2026-12-01T10:00:00Z")] },
        };
        const newerCard = { ...createEmptyProgress(), failCount: 2 };
        const newer: PendingUpload = {
            replaceAll: false,
            changes: { cards: { first: newerCard }, reviews: [reviewAt("first", "2026-12-01T10:05:00Z")] },
        };
        const combined = combinePendingUploads(older, newer);
        expect(combined?.replaceAll).toBe(false);
        expect(combined?.changes.cards?.first).toBe(newerCard);
        expect(combined?.changes.reviews).toHaveLength(2);
    });

    it("lets a newer replacement win over everything before it", () => {
        const older: PendingUpload = { replaceAll: false, changes: { reviews: [reviewAt("first", "2026-12-01T10:00:00Z")] } };
        const replacement: PendingUpload = { replaceAll: true, changes: { reviews: [] } };
        expect(combinePendingUploads(older, replacement)).toBe(replacement);
    });

    it("keeps a replacement a replacement when changes follow it", () => {
        const replacement: PendingUpload = { replaceAll: true, changes: { reviews: [] } };
        const later: PendingUpload = { replaceAll: false, changes: { reviews: [reviewAt("first", "2026-12-01T10:00:00Z")] } };
        const combined = combinePendingUploads(replacement, later);
        expect(combined?.replaceAll).toBe(true);
        expect(combined?.changes.reviews).toHaveLength(1);
    });

    it("lists each answer once, oldest first", () => {
        const first = reviewAt("card", "2026-12-02T10:00:00Z");
        const second = reviewAt("card", "2026-12-01T10:00:00Z");
        const sameAsFirst = reviewAt("card", "2026-12-02T10:00:00.000Z");
        expect(combineReviewLists([first], [second, sameAsFirst])).toEqual([second, first]);
    });
});

describe("applyPendingUpload", () => {
    it("lays unsaved changes over the account's data", () => {
        const accountData = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const unsaved = answerCard(accountData, "second-card", "2026-12-01T10:01:00Z");
        const difference = findProgressDifference(accountData, unsaved);
        expect(difference.kind).toBe("changes");
        if (difference.kind !== "changes") {
            return;
        }
        const restored = applyPendingUpload(accountData, { replaceAll: false, changes: difference.changes });
        expect(restored.reviewHistory).toHaveLength(2);
        expect(Object.keys(restored.cardProgress).sort()).toEqual(["first-card", "second-card"]);
    });

    it("uses a replacement as the whole of the data", () => {
        const accountData = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const restored = applyPendingUpload(accountData, { replaceAll: true, changes: changesForEverything(createEmptyUserData()) });
        expect(restored.reviewHistory).toHaveLength(0);
        expect(restored.cardProgress).toEqual({});
    });

    it("rebuilds the same data from what the server sends back", () => {
        const userData = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        const everything = changesForEverything(userData);
        const rebuilt = userDataFromResponse({
            user: { id: "user", name: "Name", email: "name@example.com", image: null },
            profile: everything.profile ?? null,
            cards: everything.cards ?? {},
            reviews: everything.reviews ?? [],
        });
        expect(rebuilt).toEqual(userData);
    });
});

describe("planUploadRequests", () => {
    it("sends small changes in one POST", () => {
        const requests = planUploadRequests({ replaceAll: false, changes: { reviews: manyReviews(3) } });
        expect(requests).toHaveLength(1);
        expect(requests[0].method).toBe("POST");
    });

    it("splits a large replacement into a PUT and then POSTs, with the profile only in the first", () => {
        const everything = changesForEverything({
            ...createEmptyUserData(),
            cardProgress: manyCards(MAXIMUM_CARDS_PER_REQUEST + 1),
            reviewHistory: manyReviews(MAXIMUM_REVIEWS_PER_REQUEST * 2 + 1),
        });
        const requests = planUploadRequests({ replaceAll: true, changes: everything });
        expect(requests).toHaveLength(3);
        expect(requests[0].method).toBe("PUT");
        expect(requests[1].method).toBe("POST");
        expect(requests[2].method).toBe("POST");
        expect(requests[0].changes.profile).toBeDefined();
        expect(requests[1].changes.profile).toBeUndefined();
        let cardTotal = 0;
        let reviewTotal = 0;
        for (let requestIndex = 0; requestIndex < requests.length; requestIndex++) {
            cardTotal += Object.keys(requests[requestIndex].changes.cards ?? {}).length;
            reviewTotal += (requests[requestIndex].changes.reviews ?? []).length;
            expect((requests[requestIndex].changes.reviews ?? []).length).toBeLessThanOrEqual(MAXIMUM_REVIEWS_PER_REQUEST);
        }
        expect(cardTotal).toBe(MAXIMUM_CARDS_PER_REQUEST + 1);
        expect(reviewTotal).toBe(MAXIMUM_REVIEWS_PER_REQUEST * 2 + 1);
    });

    it("still clears the account when a replacement is empty", () => {
        const requests = planUploadRequests({ replaceAll: true, changes: changesForEverything(createEmptyUserData()) });
        expect(requests).toHaveLength(1);
        expect(requests[0].method).toBe("PUT");
    });
});
