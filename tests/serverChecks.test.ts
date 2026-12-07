import { describe, expect, it } from "vitest";
import { handleApiRequest, resolveRoutePath } from "../server/apiRouter";
import { InvalidProgressError, readProgressChanges } from "../server/progressValidation";
import { findMissingSettings, readAllowedHosts, readServerConfig } from "../server/serverConfig";
import { MAXIMUM_REVIEWS_PER_REQUEST } from "../src/account/progressTypes";
import { createDefaultSettings } from "../src/storage/userDataStore";

const VERCEL_PRODUCTION = {
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_PROJECT_PRODUCTION_URL: "npl-trainer.vercel.app",
    VERCEL_BRANCH_URL: "npl-trainer-git-main-team.vercel.app",
    VERCEL_URL: "npl-trainer-abc123-team.vercel.app",
};

function validReview(): Record<string, unknown> {
    return {
        cardId: "mawl-order",
        reviewedAt: "2026-12-01T10:00:00+02:00",
        grade: "good",
        hintUsed: false,
        detail: "4 / 4 in order",
    };
}

describe("server settings", () => {
    it("trusts only this deployment's own addresses on Vercel", () => {
        const hosts = readAllowedHosts(VERCEL_PRODUCTION);
        expect(hosts).toEqual(["npl-trainer.vercel.app", "npl-trainer-git-main-team.vercel.app", "npl-trainer-abc123-team.vercel.app"]);
        for (let hostIndex = 0; hostIndex < hosts.length; hostIndex++) {
            expect(hosts[hostIndex]).not.toContain("*");
        }
    });

    it("adds extra domains and allows localhost only off Vercel", () => {
        const hosts = readAllowedHosts({ ...VERCEL_PRODUCTION, APP_HOSTS: "https://trainer.example.org/, Other.Example.org" });
        expect(hosts).toContain("trainer.example.org");
        expect(hosts).toContain("other.example.org");
        expect(readAllowedHosts({})).toEqual(["localhost:*", "127.0.0.1:*"]);
    });

    it("reads the database address and derives a steady secret from it", () => {
        const config = readServerConfig({ POSTGRES_URL: "postgres://first" });
        expect(config.databaseUrl).toBe("postgres://first");
        expect(config.authSecret.length).toBeGreaterThan(30);
        expect(readServerConfig({ POSTGRES_URL: "postgres://first" }).authSecret).toBe(config.authSecret);
        expect(readServerConfig({ POSTGRES_URL: "postgres://second" }).authSecret).not.toBe(config.authSecret);
        expect(readServerConfig({ DATABASE_URL: "postgres://first", BETTER_AUTH_SECRET: "chosen" }).authSecret).toBe("chosen");
        expect(config.usesHttps).toBe(false);
        expect(readServerConfig(VERCEL_PRODUCTION).usesHttps).toBe(true);
    });

    it("needs only the database before accounts work", () => {
        expect(findMissingSettings(readServerConfig({}))).toEqual(["DATABASE_URL"]);
        expect(findMissingSettings(readServerConfig({ DATABASE_URL: "postgres://first" }))).toEqual([]);
    });

    it("reads a Gmail app password with its spaces", () => {
        const config = readServerConfig({ SMTP_USER: "trainer@gmail.com", SMTP_PASSWORD: "abcd efgh ijkl mnop" });
        expect(config.mailServer).toEqual({
            host: "smtp.gmail.com",
            port: 465,
            user: "trainer@gmail.com",
            password: "abcdefghijklmnop",
            fromAddress: "NPL Trainer <trainer@gmail.com>",
        });
        expect(readServerConfig({ SMTP_USER: "trainer@gmail.com" }).mailServer).toBeNull();
    });
});

describe("progress sent by a browser", () => {
    it("accepts good changes and stores times in one format", () => {
        const changes = readProgressChanges({
            profile: {
                settings: createDefaultSettings(),
                corrections: {},
                contentOverrides: { "14-mawl.txt": "@tool MAWL" },
                confirmedTools: { MAWL: true },
                lastRehearsalAt: "",
            },
            cards: { "mawl-order": { failCount: 0 } },
            reviews: [validReview()],
        });
        expect(changes.reviews?.[0].reviewedAt).toBe("2026-12-01T08:00:00.000Z");
        expect(changes.profile?.confirmedTools).toEqual({ MAWL: true });
        expect(Object.keys(changes.cards ?? {})).toEqual(["mawl-order"]);
    });

    it("refuses anything malformed or too large", () => {
        const badBodies: unknown[] = [
            null,
            [],
            { reviews: [{ ...validReview(), grade: "excellent" }] },
            { reviews: [{ ...validReview(), reviewedAt: "not a time" }] },
            { reviews: [{ ...validReview(), hintUsed: "no" }] },
            { reviews: "not a list" },
            { cards: { ["x".repeat(501)]: {} } },
            { cards: { "mawl-order": "not an object" } },
            { profile: { settings: {}, corrections: {}, contentOverrides: {}, confirmedTools: { MAWL: "yes" }, lastRehearsalAt: "" } },
        ];
        const tooManyReviews = [];
        for (let reviewIndex = 0; reviewIndex <= MAXIMUM_REVIEWS_PER_REQUEST; reviewIndex++) {
            tooManyReviews.push(validReview());
        }
        badBodies.push({ reviews: tooManyReviews });
        for (let bodyIndex = 0; bodyIndex < badBodies.length; bodyIndex++) {
            expect(() => {
                readProgressChanges(badBodies[bodyIndex]);
            }).toThrow(InvalidProgressError);
        }
    });
});

describe("API routes", () => {
    it("finds the path asked for, before or after Vercel's rewrite", () => {
        expect(resolveRoutePath(new URL("https://site.example/api/progress"))).toBe("/api/progress");
        expect(resolveRoutePath(new URL("https://site.example/api?apiRoute=auth/sign-in/email"))).toBe("/api/auth/sign-in/email");
        expect(resolveRoutePath(new URL("https://site.example/api/?apiRoute=status"))).toBe("/api/status");
        expect(resolveRoutePath(new URL("https://site.example/api/auth/get-session?apiRoute=auth/get-session"))).toBe("/api/auth/get-session");
    });

    it("says what this deployment offers without a database", async () => {
        const response = await handleApiRequest(new Request("https://site.example/api/status"), { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ accountsReady: false, googleSignIn: true, passwordReset: false });
    });

    it("answers unknown paths and missing settings plainly", async () => {
        const unknownResponse = await handleApiRequest(new Request("https://site.example/api/nothing-here"), {});
        expect(unknownResponse.status).toBe(404);
        const progressResponse = await handleApiRequest(new Request("https://site.example/api?apiRoute=progress"), {});
        expect(progressResponse.status).toBe(503);
        expect(await progressResponse.json()).toEqual({ error: "not-configured", missing: ["DATABASE_URL"] });
    });
});
