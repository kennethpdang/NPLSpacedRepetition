import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card as FsrsCard, type FSRS } from "ts-fsrs";
import type { Grade } from "./gradeTypes";

// The FSRS card state, stored as plain JSON (dates as ISO strings).
export interface StoredFsrsCard {
    due: string;
    stability: number;
    difficulty: number;
    elapsed_days: number;
    scheduled_days: number;
    learning_steps: number;
    reps: number;
    lapses: number;
    state: number;
    last_review: string;
}

const schedulersByRetention: Record<string, FSRS> = {};

// Long-term mode: every grade schedules in whole days. Same-session repeats of a card graded
// Again are handled by the session queue, so a card leaves the session only after Good or Hard.
function getScheduler(desiredRetention: number): FSRS {
    const retentionKey = desiredRetention.toFixed(2);
    if (schedulersByRetention[retentionKey] === undefined) {
        const parameters = generatorParameters({
            request_retention: desiredRetention,
            enable_short_term: false,
            enable_fuzz: true,
        });
        schedulersByRetention[retentionKey] = fsrs(parameters);
    }
    return schedulersByRetention[retentionKey];
}

function toRating(grade: Grade): Rating.Again | Rating.Hard | Rating.Good {
    if (grade === "again") {
        return Rating.Again;
    }
    if (grade === "hard") {
        return Rating.Hard;
    }
    return Rating.Good;
}

function toFsrsCard(storedCard: StoredFsrsCard): FsrsCard {
    return {
        due: new Date(storedCard.due),
        stability: storedCard.stability,
        difficulty: storedCard.difficulty,
        elapsed_days: storedCard.elapsed_days,
        scheduled_days: storedCard.scheduled_days,
        learning_steps: storedCard.learning_steps,
        reps: storedCard.reps,
        lapses: storedCard.lapses,
        state: storedCard.state as State,
        last_review: storedCard.last_review.length > 0 ? new Date(storedCard.last_review) : undefined,
    };
}

function toStoredCard(fsrsCard: FsrsCard): StoredFsrsCard {
    return {
        due: fsrsCard.due.toISOString(),
        stability: fsrsCard.stability,
        difficulty: fsrsCard.difficulty,
        elapsed_days: fsrsCard.elapsed_days,
        scheduled_days: fsrsCard.scheduled_days,
        learning_steps: fsrsCard.learning_steps,
        reps: fsrsCard.reps,
        lapses: fsrsCard.lapses,
        state: fsrsCard.state,
        last_review: fsrsCard.last_review === undefined ? "" : fsrsCard.last_review.toISOString(),
    };
}

export function applyGrade(storedCard: StoredFsrsCard | null, grade: Grade, reviewedAt: Date, desiredRetention: number): StoredFsrsCard {
    const scheduler = getScheduler(desiredRetention);
    const currentCard = storedCard === null ? createEmptyCard(reviewedAt) : toFsrsCard(storedCard);
    const result = scheduler.next(currentCard, reviewedAt, toRating(grade));
    return toStoredCard(result.card);
}

// The chance of recalling the card now, from 0 to 1.
export function getRetrievability(storedCard: StoredFsrsCard, now: Date, desiredRetention: number): number {
    const scheduler = getScheduler(desiredRetention);
    return scheduler.get_retrievability(toFsrsCard(storedCard), now, false);
}

export function describeInterval(storedCard: StoredFsrsCard, now: Date): string {
    const dueDate = new Date(storedCard.due);
    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const dayCount = Math.max(1, Math.round((dueDate.getTime() - now.getTime()) / millisecondsPerDay));
    if (dayCount === 1) {
        return "tomorrow";
    }
    if (dayCount < 45) {
        return `in ${dayCount} days`;
    }
    const monthCount = Math.round(dayCount / 30);
    return `in about ${monthCount} months`;
}
