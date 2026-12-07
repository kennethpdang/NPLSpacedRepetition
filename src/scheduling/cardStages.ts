import type { Deck, StudyCard } from "../cards/cardTypes";
import type { ReviewRecord, UserData } from "../storage/userDataStore";
import { isActiveCard, isIntroduced, isSameLocalDay } from "./cardStatus";
import type { Grade } from "./gradeTypes";

// A card that grows is one card to the learner and a chain of stage cards underneath. Only one stage of
// a chain is in play at a time: the last stage that has started (the first stage before any has). Once
// the stage in play is known, the next stage is ready to start as a new card, ahead of other new cards.
// When it starts, the stage before it has grown into it and stops coming up. Each stage keeps its own
// history, so suspending or deleting a later stage brings the earlier one back where it left off.

// A stage is known once it is answered with no mistakes on this many days in a row.
export const MASTERY_DAY_COUNT = 2;

export interface StageStatus {
    // Earlier stages of cards that have grown. They no longer come up.
    grownCardIds: Set<string>;
    // Later stages that have not started yet.
    waitingCardIds: Set<string>;
    // Waiting stages that can start now, since the stage before them is known.
    readyCardIds: Set<string>;
}

// Days in a row with no mistakes, counting back from the last review: a review graded Hard or Again
// ends the count. A review not yet saved can be counted as the latest one.
export function countCleanDaysInRow(reviewHistory: ReviewRecord[], cardId: string, latestGrade: Grade | null, latestDate: Date): number {
    let dayCount = 0;
    let lastCountedDay: Date | null = null;
    if (latestGrade !== null) {
        if (latestGrade !== "good") {
            return 0;
        }
        dayCount = 1;
        lastCountedDay = latestDate;
    }
    for (let reviewIndex = reviewHistory.length - 1; reviewIndex >= 0 && dayCount < MASTERY_DAY_COUNT; reviewIndex--) {
        const record = reviewHistory[reviewIndex];
        if (record.cardId !== cardId) {
            continue;
        }
        if (record.grade !== "good") {
            break;
        }
        const reviewDate = new Date(record.reviewedAt);
        if (lastCountedDay === null || !isSameLocalDay(reviewDate, lastCountedDay)) {
            dayCount += 1;
            lastCountedDay = reviewDate;
        }
    }
    return dayCount;
}

export function isStageKnown(userData: UserData, cardId: string): boolean {
    const progress = userData.cardProgress[cardId];
    if (progress === undefined || !isIntroduced(progress) || progress.pendingRelearn) {
        return false;
    }
    return countCleanDaysInRow(userData.reviewHistory, cardId, null, new Date()) >= MASTERY_DAY_COUNT;
}

function isStartedAndActive(userData: UserData, cardId: string): boolean {
    const progress = userData.cardProgress[cardId];
    return isIntroduced(progress) && isActiveCard(progress);
}

export function findStageStatus(deck: Deck, userData: UserData): StageStatus {
    const status: StageStatus = {
        grownCardIds: new Set<string>(),
        waitingCardIds: new Set<string>(),
        readyCardIds: new Set<string>(),
    };
    const chainKeys = Object.keys(deck.stageChains);
    for (let chainIndex = 0; chainIndex < chainKeys.length; chainIndex++) {
        const stageCardIds = deck.stageChains[chainKeys[chainIndex]];
        let currentStageIndex = 0;
        for (let stageIndex = stageCardIds.length - 1; stageIndex > 0; stageIndex--) {
            if (isStartedAndActive(userData, stageCardIds[stageIndex])) {
                currentStageIndex = stageIndex;
                break;
            }
        }
        for (let stageIndex = 0; stageIndex < stageCardIds.length; stageIndex++) {
            if (stageIndex < currentStageIndex) {
                status.grownCardIds.add(stageCardIds[stageIndex]);
            } else if (stageIndex > currentStageIndex) {
                status.waitingCardIds.add(stageCardIds[stageIndex]);
            }
        }
        const currentCardId = stageCardIds[currentStageIndex];
        const nextStageIndex = currentStageIndex + 1;
        if (nextStageIndex < stageCardIds.length && isActiveCard(userData.cardProgress[currentCardId]) && isStageKnown(userData, currentCardId)) {
            status.readyCardIds.add(stageCardIds[nextStageIndex]);
        }
    }
    return status;
}

// True for a card that comes up for review and counts in progress: active, and the stage of its chain in play.
export function isCardInPlay(card: StudyCard, status: StageStatus, userData: UserData): boolean {
    if (!isActiveCard(userData.cardProgress[card.id])) {
        return false;
    }
    return !status.grownCardIds.has(card.id) && !status.waitingCardIds.has(card.id);
}

// True when the card may start as a new card as far as its stages go: it is in play, or a stage that is ready.
export function mayStartByStage(card: StudyCard, status: StageStatus): boolean {
    if (status.grownCardIds.has(card.id)) {
        return false;
    }
    return !status.waitingCardIds.has(card.id) || status.readyCardIds.has(card.id);
}

function stageCardAt(card: StudyCard, deck: Deck, stageOffset: number): StudyCard | null {
    if (card.stage === undefined) {
        return null;
    }
    const stageCardIds = deck.stageChains[card.stage.chainKey];
    const stageIndex = card.stage.stageNumber - 1 + stageOffset;
    if (stageCardIds === undefined || stageIndex < 0 || stageIndex >= stageCardIds.length) {
        return null;
    }
    const stageCard = deck.cardsById[stageCardIds[stageIndex]];
    return stageCard === undefined ? null : stageCard;
}

export function nextStageOf(card: StudyCard, deck: Deck): StudyCard | null {
    return stageCardAt(card, deck, 1);
}

export function previousStageOf(card: StudyCard, deck: Deck): StudyCard | null {
    return stageCardAt(card, deck, -1);
}

// True when the review being graded now makes the card known, so its next stage can start.
export function becomesKnownWith(card: StudyCard, deck: Deck, userData: UserData, grade: Grade, now: Date): boolean {
    if (nextStageOf(card, deck) === null) {
        return false;
    }
    return countCleanDaysInRow(userData.reviewHistory, card.id, grade, now) >= MASTERY_DAY_COUNT;
}

// The line under the grade of a card that will grow: what it grows into, and when.
export function describeGrowth(card: StudyCard, deck: Deck, userData: UserData, grade: Grade, now: Date): string {
    const nextStage = nextStageOf(card, deck);
    if (nextStage === null || nextStage.stage === undefined || grade !== "good") {
        return "";
    }
    const addition = nextStage.stage.addedDescription;
    if (becomesKnownWith(card, deck, userData, grade, now)) {
        return `You know this card now, so it grows: it comes back as a new card with ${addition}.`;
    }
    return `Get it right again on another day and this card grows, with ${addition}.`;
}
