import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getMigrations } from "better-auth/db/migration";
import { createAuthOptions } from "../server/auth";
import { applyMigrations } from "../server/database";
import { loadProgress, replaceProgress, saveProgressChanges } from "../server/progressStore";
import { readServerConfig } from "../server/serverConfig";
import { createDefaultSettings, createEmptyProgress, type ReviewRecord } from "../src/storage/userDataStore";

// Runs against a real Postgres database, only when TEST_DATABASE_URL names a throwaway one:
//   TEST_DATABASE_URL=postgres://user:password@localhost:5432/trainer_test npm test
// It deletes this app's tables in that database first.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "";
const APP_TABLES = ["review_log", "card_progress", "learner_profile", "rateLimit", "verification", "account", "session", "user", "app_schema_migration"];

function reviewAt(cardId: string, reviewedAt: string): ReviewRecord {
    return {
        cardId: cardId,
        reviewedAt: reviewedAt,
        grade: "good",
        hintUsed: false,
        detail: "",
    };
}

async function createUser(pool: pg.Pool, userId: string): Promise<void> {
    await pool.query(
        `insert into "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") values ($1, $2, $3, false, now(), now())`,
        [userId, userId, `${userId}@example.com`],
    );
}

describe.skipIf(TEST_DATABASE_URL.length === 0)("database", () => {
    let pool: pg.Pool;

    beforeAll(async () => {
        pool = new pg.Pool({ connectionString: TEST_DATABASE_URL, max: 3 });
        for (let tableIndex = 0; tableIndex < APP_TABLES.length; tableIndex++) {
            await pool.query(`drop table if exists "${APP_TABLES[tableIndex]}" cascade`);
        }
        await applyMigrations(pool);
    });

    afterAll(async () => {
        await pool.end();
    });

    it("can run its migrations again without changes", async () => {
        await applyMigrations(pool);
        const versions = await pool.query(`select "version" from "app_schema_migration"`);
        expect(versions.rows).toHaveLength(1);
    });

    it("has every table and column Better Auth expects", async () => {
        const config = readServerConfig({ DATABASE_URL: TEST_DATABASE_URL, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" });
        const migrations = await getMigrations({ ...createAuthOptions(config), database: pool }, { throwOnUnsafe: false });
        expect(migrations.toBeCreated).toEqual([]);
        expect(migrations.toBeAdded).toEqual([]);
        expect(migrations.toBeAddedIndexes).toEqual([]);
    });

    it("saves, adds to and replaces one account's progress without touching another's", async () => {
        await createUser(pool, "first-user");
        await createUser(pool, "second-user");
        const profile = {
            settings: createDefaultSettings(),
            corrections: {},
            contentOverrides: {},
            confirmedTools: { MAWL: true },
            lastRehearsalAt: "",
        };
        await saveProgressChanges(pool, "first-user", {
            profile: profile,
            cards: { "mawl-order": { ...createEmptyProgress(), failCount: 1 } },
            reviews: [reviewAt("mawl-order", "2026-12-01T10:00:00.000Z")],
        });
        await saveProgressChanges(pool, "second-user", {
            reviews: [reviewAt("sword-order", "2026-12-01T11:00:00.000Z")],
        });
        // The same answer sent twice (a retry) is stored once; a newer card state replaces the older.
        await saveProgressChanges(pool, "first-user", {
            cards: { "mawl-order": { ...createEmptyProgress(), failCount: 2 } },
            reviews: [reviewAt("mawl-order", "2026-12-01T10:00:00.000Z"), reviewAt("mawl-order", "2026-12-02T10:00:00.000Z")],
        });

        const firstProgress = await loadProgress(pool, "first-user");
        expect(firstProgress.profile?.confirmedTools).toEqual({ MAWL: true });
        expect(firstProgress.cards["mawl-order"].failCount).toBe(2);
        expect(firstProgress.reviews.map((review) => review.reviewedAt)).toEqual(["2026-12-01T10:00:00.000Z", "2026-12-02T10:00:00.000Z"]);

        await replaceProgress(pool, "first-user", { reviews: [reviewAt("fatr-order", "2026-12-03T10:00:00.000Z")] });
        const replacedProgress = await loadProgress(pool, "first-user");
        expect(replacedProgress.profile).toBeNull();
        expect(replacedProgress.cards).toEqual({});
        expect(replacedProgress.reviews.map((review) => review.cardId)).toEqual(["fatr-order"]);

        const secondProgress = await loadProgress(pool, "second-user");
        expect(secondProgress.reviews.map((review) => review.cardId)).toEqual(["sword-order"]);
    });

    it("deletes an account's progress with the account", async () => {
        await pool.query(`delete from "user" where "id" = $1`, ["second-user"]);
        const leftover = await pool.query(`select count(*)::int as "count" from "review_log" where "user_id" = $1`, ["second-user"]);
        expect(leftover.rows[0].count).toBe(0);
    });
});
