import { describe, expect, it } from "vitest";
import { buildDeck } from "../src/cards/cardGenerator";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { buildPractiseEarlyEntries, buildReviewForecast, findNextReview, summarizeDeckProgress } from "../src/scheduling/reviewOutlook";
import { buildSessionPlan, countCardsNotStarted, countIntroducedToday, LEARN_MORE_CARD_COUNT } from "../src/scheduling/sessionBuilder";
import { createEmptyProgress, createEmptyUserData, type UserData } from "../src/storage/userDataStore";

const starterDeck = buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));
const MORNING = new Date("2026-12-06T09:00:00");
const EVENING = new Date("2026-12-06T20:00:00");

// Every card a learner can start before any card has grown: all but the later stages of cards that grow.
function countStartableCards(): number {
    let startableCount = 0;
    for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
        const stage = starterDeck.cards[cardIndex].stage;
        if (stage === undefined || stage.stageNumber === 1) {
            startableCount += 1;
        }
    }
    return startableCount;
}

// Answers every card of today's session with Good, as a learner would.
function studySession(userData: UserData, now: Date, extraNewCards: number): UserData {
    const plan = buildSessionPlan(starterDeck, userData, now, extraNewCards);
    let updatedData = userData;
    for (let entryIndex = 0; entryIndex < plan.entries.length; entryIndex++) {
        updatedData = recordReview(updatedData, {
            cardId: plan.entries[entryIndex].cardId,
            grade: "good",
            hintUsed: false,
            detail: "",
            itemOutcomes: [],
        }, now);
    }
    return updatedData;
}

describe("Today screen", () => {
    it("does not count cards that are no longer in the deck toward today's new cards", () => {
        const userData = createEmptyUserData();
        for (let oldCardNumber = 1; oldCardNumber <= 5; oldCardNumber++) {
            const oldProgress = createEmptyProgress();
            oldProgress.firstStudiedAt = MORNING.toISOString();
            userData.cardProgress[`list-old-flashcard-${oldCardNumber}`] = oldProgress;
        }
        expect(countIntroducedToday(starterDeck, userData, EVENING)).toBe(0);
        const plan = buildSessionPlan(starterDeck, userData, EVENING, 0);
        expect(plan.newIncluded).toBe(5);
    });

    it("empties today's session once the new cards are learned, and offers more on request", () => {
        const afterSession = studySession(createEmptyUserData(), MORNING, 0);
        expect(countIntroducedToday(starterDeck, afterSession, EVENING)).toBe(5);
        expect(buildSessionPlan(starterDeck, afterSession, EVENING, 0).entries.length).toBe(0);

        const morePlan = buildSessionPlan(starterDeck, afterSession, EVENING, LEARN_MORE_CARD_COUNT);
        expect(morePlan.newIncluded).toBe(LEARN_MORE_CARD_COUNT);
        expect(countCardsNotStarted(starterDeck, afterSession)).toBe(countStartableCards() - 5);
    });

    it("says when the next reviews come and how many", () => {
        const afterSession = studySession(createEmptyUserData(), MORNING, 0);
        const nextReview = findNextReview(starterDeck, afterSession, EVENING);
        expect(nextReview).not.toBeNull();
        if (nextReview !== null) {
            expect(nextReview.daysFromToday).toBeGreaterThanOrEqual(1);
            expect(nextReview.cardCount).toBeGreaterThanOrEqual(1);
        }

        const forecast = buildReviewForecast(starterDeck, afterSession, EVENING, 30);
        expect(forecast[0].cardCount).toBe(0);
        let forecastTotal = 0;
        for (let dayIndex = 0; dayIndex < forecast.length; dayIndex++) {
            forecastTotal += forecast[dayIndex].cardCount;
        }
        expect(forecastTotal).toBe(5);
        expect(findNextReview(starterDeck, createEmptyUserData(), EVENING)).toBeNull();
    });

    it("counts started and strong cards", () => {
        const afterSession = studySession(createEmptyUserData(), MORNING, 0);
        const deckProgress = summarizeDeckProgress(starterDeck, afterSession, EVENING);
        expect(deckProgress.activeCount).toBe(countStartableCards());
        expect(deckProgress.startedCount).toBe(5);
        expect(deckProgress.strongCount).toBe(5);
    });

    it("offers early practice the next day, but not for cards already answered today", () => {
        const afterSession = studySession(createEmptyUserData(), MORNING, 0);
        expect(buildPractiseEarlyEntries(starterDeck, afterSession, EVENING, 10).length).toBe(0);

        const nextMorning = new Date("2026-12-07T09:00:00");
        const earlyEntries = buildPractiseEarlyEntries(starterDeck, afterSession, nextMorning, 3);
        expect(earlyEntries.length).toBe(3);
        for (let entryIndex = 0; entryIndex < earlyEntries.length; entryIndex++) {
            expect(earlyEntries[entryIndex].isNew).toBe(false);
        }
    });
});
