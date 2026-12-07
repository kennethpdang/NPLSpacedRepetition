import { describe, expect, it } from "vitest";
import { combineProgress, describeSummary, hasAnyProgress, summarizeProgress } from "../src/account/earlierProgress";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { createEmptyUserData, type UserData } from "../src/storage/userDataStore";

function answerCard(userData: UserData, cardId: string, reviewedAt: string): UserData {
    return recordReview(userData, {
        cardId: cardId,
        grade: "good",
        hintUsed: false,
        detail: "",
        itemOutcomes: [],
    }, new Date(reviewedAt));
}

describe("combineProgress", () => {
    it("keeps every answer from both and the most recent state of each card", () => {
        let accountData = answerCard(createEmptyUserData(), "shared-card", "2026-12-01T10:00:00Z");
        accountData = answerCard(accountData, "account-card", "2026-12-02T10:00:00Z");
        let earlierData = answerCard(createEmptyUserData(), "shared-card", "2026-12-03T10:00:00Z");
        earlierData = answerCard(earlierData, "earlier-card", "2026-11-20T10:00:00Z");

        const combined = combineProgress(accountData, earlierData);
        expect(combined.reviewHistory.map((review) => review.reviewedAt)).toEqual([
            "2026-11-20T10:00:00.000Z",
            "2026-12-01T10:00:00.000Z",
            "2026-12-02T10:00:00.000Z",
            "2026-12-03T10:00:00.000Z",
        ]);
        expect(combined.cardProgress["shared-card"]).toBe(earlierData.cardProgress["shared-card"]);
        expect(combined.cardProgress["account-card"]).toBe(accountData.cardProgress["account-card"]);
        expect(combined.cardProgress["earlier-card"]).toBe(earlierData.cardProgress["earlier-card"]);
    });

    it("keeps the account's settings once the account has progress", () => {
        const accountData = answerCard(createEmptyUserData(), "card", "2026-12-01T10:00:00Z");
        const earlierData = { ...answerCard(createEmptyUserData(), "card", "2026-11-01T10:00:00Z"), settings: { desiredRetention: 0.85, newCardsPerDay: 9, sessionMinutes: 20 } };
        expect(combineProgress(accountData, earlierData).settings).toEqual(accountData.settings);
    });

    it("brings the earlier settings to an account with no progress yet", () => {
        const earlierSettings = { desiredRetention: 0.85, newCardsPerDay: 9, sessionMinutes: 20 };
        const earlierData = { ...answerCard(createEmptyUserData(), "card", "2026-11-01T10:00:00Z"), settings: earlierSettings };
        expect(combineProgress(createEmptyUserData(), earlierData).settings).toEqual(earlierSettings);
    });

    it("keeps a tool confirmed on either side, and the account's own edits", () => {
        const accountData = { ...createEmptyUserData(), confirmedTools: { MAWL: false, SWORD: true }, contentOverrides: { "a.txt": "account" } };
        const earlierData = { ...createEmptyUserData(), confirmedTools: { MAWL: true }, contentOverrides: { "a.txt": "earlier", "b.txt": "earlier" } };
        const combined = combineProgress(accountData, earlierData);
        expect(combined.confirmedTools).toEqual({ MAWL: true, SWORD: true });
        expect(combined.contentOverrides).toEqual({ "a.txt": "account", "b.txt": "earlier" });
    });
});

describe("summaries of earlier progress", () => {
    it("counts answers and studied cards", () => {
        let userData = answerCard(createEmptyUserData(), "first-card", "2026-12-01T10:00:00Z");
        userData = answerCard(userData, "first-card", "2026-12-02T10:00:00Z");
        userData = answerCard(userData, "second-card", "2026-12-02T10:00:00Z");
        const summary = summarizeProgress(userData);
        expect(summary).toEqual({ answerCount: 3, cardCount: 2 });
        expect(describeSummary(summary)).toBe("3 answers on 2 cards");
        expect(describeSummary({ answerCount: 1, cardCount: 1 })).toBe("1 answer on 1 card");
    });

    it("treats empty data as no progress", () => {
        expect(hasAnyProgress(createEmptyUserData())).toBe(false);
        expect(hasAnyProgress(answerCard(createEmptyUserData(), "card", "2026-12-01T10:00:00Z"))).toBe(true);
    });
});
