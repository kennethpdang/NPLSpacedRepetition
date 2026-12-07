import type pg from "pg";
import type { LearnerProfile, ProgressChanges } from "../src/account/progressTypes.js";
import type { CardProgress, ReviewRecord } from "../src/storage/userDataStore.js";

// Reads and writes one account's progress. Every query names the account's user id,
// so one person's rows are never read or written for another.

export interface StoredProgress {
    profile: LearnerProfile | null;
    cards: Record<string, CardProgress>;
    reviews: ReviewRecord[];
}

interface ProfileRow {
    settings: LearnerProfile["settings"];
    corrections: LearnerProfile["corrections"];
    content_overrides: Record<string, string>;
    confirmed_tools: Record<string, boolean>;
    last_rehearsal_at: string;
}

interface CardRow {
    card_id: string;
    progress: CardProgress;
}

interface ReviewRow {
    card_id: string;
    reviewed_at: Date;
    grade: ReviewRecord["grade"];
    hint_used: boolean;
    detail: string;
}

type Queryable = pg.Pool | pg.PoolClient;

export async function loadProgress(database: Queryable, userId: string): Promise<StoredProgress> {
    const profileResult = await database.query<ProfileRow>(
        `select "settings", "corrections", "content_overrides", "confirmed_tools", "last_rehearsal_at"
         from "learner_profile" where "user_id" = $1`,
        [userId],
    );
    const cardResult = await database.query<CardRow>(
        `select "card_id", "progress" from "card_progress" where "user_id" = $1`,
        [userId],
    );
    const reviewResult = await database.query<ReviewRow>(
        `select "card_id", "reviewed_at", "grade", "hint_used", "detail"
         from "review_log" where "user_id" = $1 order by "reviewed_at", "id"`,
        [userId],
    );

    let profile: LearnerProfile | null = null;
    if (profileResult.rows.length > 0) {
        const profileRow = profileResult.rows[0];
        profile = {
            settings: profileRow.settings,
            corrections: profileRow.corrections,
            contentOverrides: profileRow.content_overrides,
            confirmedTools: profileRow.confirmed_tools,
            lastRehearsalAt: profileRow.last_rehearsal_at,
        };
    }
    const cards: Record<string, CardProgress> = {};
    for (let rowIndex = 0; rowIndex < cardResult.rows.length; rowIndex++) {
        cards[cardResult.rows[rowIndex].card_id] = cardResult.rows[rowIndex].progress;
    }
    const reviews: ReviewRecord[] = [];
    for (let rowIndex = 0; rowIndex < reviewResult.rows.length; rowIndex++) {
        const reviewRow = reviewResult.rows[rowIndex];
        reviews.push({
            cardId: reviewRow.card_id,
            reviewedAt: new Date(reviewRow.reviewed_at).toISOString(),
            grade: reviewRow.grade,
            hintUsed: reviewRow.hint_used,
            detail: reviewRow.detail,
        });
    }
    return {
        profile: profile,
        cards: cards,
        reviews: reviews,
    };
}

async function writeProfile(client: pg.PoolClient, userId: string, profile: LearnerProfile): Promise<void> {
    await client.query(
        `insert into "learner_profile"
             ("user_id", "settings", "corrections", "content_overrides", "confirmed_tools", "last_rehearsal_at", "updated_at")
         values ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5::jsonb, $6, now())
         on conflict ("user_id") do update set
             "settings" = excluded."settings",
             "corrections" = excluded."corrections",
             "content_overrides" = excluded."content_overrides",
             "confirmed_tools" = excluded."confirmed_tools",
             "last_rehearsal_at" = excluded."last_rehearsal_at",
             "updated_at" = now()`,
        [
            userId,
            JSON.stringify(profile.settings),
            JSON.stringify(profile.corrections),
            JSON.stringify(profile.contentOverrides),
            JSON.stringify(profile.confirmedTools),
            profile.lastRehearsalAt,
        ],
    );
}

// All cards go in one statement: Postgres expands the JSON list into rows.
async function writeCards(client: pg.PoolClient, userId: string, cards: Record<string, CardProgress>): Promise<void> {
    const cardIds = Object.keys(cards);
    if (cardIds.length === 0) {
        return;
    }
    const cardRows = [];
    for (let cardIndex = 0; cardIndex < cardIds.length; cardIndex++) {
        cardRows.push({
            card_id: cardIds[cardIndex],
            progress: cards[cardIds[cardIndex]],
        });
    }
    await client.query(
        `insert into "card_progress" ("user_id", "card_id", "progress", "updated_at")
         select $1, "card"."card_id", "card"."progress", now()
         from jsonb_to_recordset($2::jsonb) as "card"("card_id" text, "progress" jsonb)
         on conflict ("user_id", "card_id") do update set
             "progress" = excluded."progress",
             "updated_at" = now()`,
        [userId, JSON.stringify(cardRows)],
    );
}

// An answer sent twice (after a lost connection) is stored once.
async function writeReviews(client: pg.PoolClient, userId: string, reviews: ReviewRecord[]): Promise<void> {
    if (reviews.length === 0) {
        return;
    }
    const reviewRows = [];
    for (let reviewIndex = 0; reviewIndex < reviews.length; reviewIndex++) {
        const review = reviews[reviewIndex];
        reviewRows.push({
            card_id: review.cardId,
            reviewed_at: review.reviewedAt,
            grade: review.grade,
            hint_used: review.hintUsed,
            detail: review.detail,
        });
    }
    await client.query(
        `insert into "review_log" ("user_id", "card_id", "reviewed_at", "grade", "hint_used", "detail")
         select $1, "review"."card_id", "review"."reviewed_at", "review"."grade", "review"."hint_used", "review"."detail"
         from jsonb_to_recordset($2::jsonb) as "review"("card_id" text, "reviewed_at" timestamptz, "grade" text, "hint_used" boolean, "detail" text)
         on conflict ("user_id", "card_id", "reviewed_at") do nothing`,
        [userId, JSON.stringify(reviewRows)],
    );
}

async function writeChanges(client: pg.PoolClient, userId: string, changes: ProgressChanges): Promise<void> {
    if (changes.profile !== undefined) {
        await writeProfile(client, userId, changes.profile);
    }
    if (changes.cards !== undefined) {
        await writeCards(client, userId, changes.cards);
    }
    if (changes.reviews !== undefined) {
        await writeReviews(client, userId, changes.reviews);
    }
}

async function runInTransaction(pool: pg.Pool, work: (client: pg.PoolClient) => Promise<void>): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query("begin");
        await work(client);
        await client.query("commit");
    } catch (transactionError) {
        await client.query("rollback").catch(() => {
            return undefined;
        });
        throw transactionError;
    } finally {
        client.release();
    }
}

export function saveProgressChanges(pool: pg.Pool, userId: string, changes: ProgressChanges): Promise<void> {
    return runInTransaction(pool, (client) => {
        return writeChanges(client, userId, changes);
    });
}

// Replaces everything the account has with what is sent (restore, start over, bringing in earlier progress).
export function replaceProgress(pool: pg.Pool, userId: string, changes: ProgressChanges): Promise<void> {
    return runInTransaction(pool, async (client) => {
        await client.query(`delete from "review_log" where "user_id" = $1`, [userId]);
        await client.query(`delete from "card_progress" where "user_id" = $1`, [userId]);
        await client.query(`delete from "learner_profile" where "user_id" = $1`, [userId]);
        await writeChanges(client, userId, changes);
    });
}
