import type { Deck } from "../cards/cardTypes";
import type { CardProgress, UserData } from "../storage/userDataStore";
import { findStageStatus, isCardInPlay } from "./cardStages";
import { isActiveCard, isDue, isIntroduced, isSameLocalDay, isStrong } from "./cardStatus";
import type { SessionEntry } from "./sessionBuilder";

// What is coming up: reviews per day, the next review day, overall progress,
// and extra practice for days when nothing is due.

export interface DayForecast {
    date: Date;
    cardCount: number;
}

export interface NextReview {
    date: Date;
    cardCount: number;
    daysFromToday: number;
}

export interface DeckProgress {
    activeCount: number;
    startedCount: number;
    strongCount: number;
}

export const FORECAST_DAY_COUNT = 7;
export const PRACTISE_EARLY_CARD_COUNT = 10;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function startOfLocalDay(date: Date): Date {
    const dayStart = new Date(date.getTime());
    dayStart.setHours(0, 0, 0, 0);
    return dayStart;
}

// Whole local days from one date to another: 0 for the same day, 1 for the next day.
export function localDaysBetween(fromDate: Date, toDate: Date): number {
    const differenceInMilliseconds = startOfLocalDay(toDate).getTime() - startOfLocalDay(fromDate).getTime();
    return Math.round(differenceInMilliseconds / MILLISECONDS_PER_DAY);
}

// The day a started card comes up: 0 when it is due today or overdue, 1 tomorrow, and so on.
// Null for a card that is new, suspended or deleted.
function reviewDayOf(progress: CardProgress | undefined, now: Date): number | null {
    if (progress === undefined || progress.fsrsCard === null || !isActiveCard(progress)) {
        return null;
    }
    if (isDue(progress, now)) {
        return 0;
    }
    return localDaysBetween(now, new Date(progress.fsrsCard.due));
}

// Reviews on each of the next days, today first. New cards are not counted, nor stages a card has grown out of.
export function buildReviewForecast(deck: Deck, userData: UserData, now: Date, dayCount: number): DayForecast[] {
    const stageStatus = findStageStatus(deck, userData);
    const forecast: DayForecast[] = [];
    for (let dayIndex = 0; dayIndex < dayCount; dayIndex++) {
        const dayDate = startOfLocalDay(now);
        dayDate.setDate(dayDate.getDate() + dayIndex);
        forecast.push({
            date: dayDate,
            cardCount: 0,
        });
    }
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (!isCardInPlay(card, stageStatus, userData)) {
            continue;
        }
        const reviewDay = reviewDayOf(userData.cardProgress[card.id], now);
        if (reviewDay !== null && reviewDay < dayCount) {
            forecast[reviewDay].cardCount += 1;
        }
    }
    return forecast;
}

// The first day after today with reviews, or null when no card has been started.
export function findNextReview(deck: Deck, userData: UserData, now: Date): NextReview | null {
    const stageStatus = findStageStatus(deck, userData);
    let earliestDay = -1;
    let cardCount = 0;
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (!isCardInPlay(card, stageStatus, userData)) {
            continue;
        }
        const reviewDay = reviewDayOf(userData.cardProgress[card.id], now);
        if (reviewDay === null || reviewDay === 0) {
            continue;
        }
        if (earliestDay === -1 || reviewDay < earliestDay) {
            earliestDay = reviewDay;
            cardCount = 1;
        } else if (reviewDay === earliestDay) {
            cardCount += 1;
        }
    }
    if (earliestDay === -1) {
        return null;
    }
    const reviewDate = startOfLocalDay(now);
    reviewDate.setDate(reviewDate.getDate() + earliestDay);
    return {
        date: reviewDate,
        cardCount: cardCount,
        daysFromToday: earliestDay,
    };
}

// A card that grows counts once, as the stage of it in play.
export function summarizeDeckProgress(deck: Deck, userData: UserData, now: Date): DeckProgress {
    const stageStatus = findStageStatus(deck, userData);
    const deckProgress: DeckProgress = {
        activeCount: 0,
        startedCount: 0,
        strongCount: 0,
    };
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        const progress = userData.cardProgress[card.id];
        if (!isCardInPlay(card, stageStatus, userData)) {
            continue;
        }
        deckProgress.activeCount += 1;
        if (isIntroduced(progress)) {
            deckProgress.startedCount += 1;
        }
        if (isStrong(progress, now, userData.settings.desiredRetention)) {
            deckProgress.strongCount += 1;
        }
    }
    return deckProgress;
}

function wasReviewedToday(progress: CardProgress, now: Date): boolean {
    if (progress.fsrsCard === null || progress.fsrsCard.last_review.length === 0) {
        return false;
    }
    return isSameLocalDay(new Date(progress.fsrsCard.last_review), now);
}

interface EarlyCandidate {
    cardId: string;
    dueTime: number;
}

// Extra practice when nothing is due: the started cards that come up soonest.
// Cards already answered today are left out, since a second try the same day adds little.
export function buildPractiseEarlyEntries(deck: Deck, userData: UserData, now: Date, cardCount: number): SessionEntry[] {
    const stageStatus = findStageStatus(deck, userData);
    const candidates: EarlyCandidate[] = [];
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const cardId = deck.cards[cardIndex].id;
        const progress = userData.cardProgress[cardId];
        if (progress === undefined || progress.fsrsCard === null || !isCardInPlay(deck.cards[cardIndex], stageStatus, userData)) {
            continue;
        }
        if (isDue(progress, now) || wasReviewedToday(progress, now)) {
            continue;
        }
        candidates.push({
            cardId: cardId,
            dueTime: new Date(progress.fsrsCard.due).getTime(),
        });
    }
    candidates.sort((firstCandidate, secondCandidate) => {
        return firstCandidate.dueTime - secondCandidate.dueTime;
    });
    const entries: SessionEntry[] = [];
    for (let candidateIndex = 0; candidateIndex < candidates.length && candidateIndex < cardCount; candidateIndex++) {
        entries.push({
            cardId: candidates[candidateIndex].cardId,
            isNew: false,
        });
    }
    return entries;
}
