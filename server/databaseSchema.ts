// The database tables, created the first time the server runs against an empty database.
//
// Each migration runs once, in order, and is recorded in app_schema_migration. To change the
// tables, add a new migration at the end; never edit one that has already run.
//
// Migration 1 holds the tables Better Auth needs (user, session, account, verification and
// rateLimit, as printed by `npx auth@latest generate` for this app's options) and the app's own:
// learner_profile (settings and other small records), card_progress (one row per card) and
// review_log (one row per answer). Deleting a user deletes all of their rows.

export interface DatabaseMigration {
    version: number;
    statements: string[];
}

export const MIGRATION_TABLE_STATEMENT = `create table if not exists "app_schema_migration" (
    "version" integer not null primary key,
    "appliedAt" timestamptz default CURRENT_TIMESTAMP not null
)`;

export const DATABASE_MIGRATIONS: DatabaseMigration[] = [
    {
        version: 1,
        statements: [
            `create table if not exists "user" (
                "id" text not null primary key,
                "name" text not null,
                "email" text not null unique,
                "emailVerified" boolean not null,
                "image" text,
                "createdAt" timestamptz default CURRENT_TIMESTAMP not null,
                "updatedAt" timestamptz default CURRENT_TIMESTAMP not null
            )`,
            `create table if not exists "session" (
                "id" text not null primary key,
                "expiresAt" timestamptz not null,
                "token" text not null unique,
                "createdAt" timestamptz default CURRENT_TIMESTAMP not null,
                "updatedAt" timestamptz not null,
                "ipAddress" text,
                "userAgent" text,
                "userId" text not null references "user" ("id") on delete cascade
            )`,
            `create table if not exists "account" (
                "id" text not null primary key,
                "accountId" text not null,
                "providerId" text not null,
                "userId" text not null references "user" ("id") on delete cascade,
                "accessToken" text,
                "refreshToken" text,
                "idToken" text,
                "accessTokenExpiresAt" timestamptz,
                "refreshTokenExpiresAt" timestamptz,
                "scope" text,
                "password" text,
                "createdAt" timestamptz default CURRENT_TIMESTAMP not null,
                "updatedAt" timestamptz not null
            )`,
            `create table if not exists "verification" (
                "id" text not null primary key,
                "identifier" text not null,
                "value" text not null,
                "expiresAt" timestamptz not null,
                "createdAt" timestamptz default CURRENT_TIMESTAMP not null,
                "updatedAt" timestamptz default CURRENT_TIMESTAMP not null
            )`,
            `create table if not exists "rateLimit" (
                "id" text not null primary key,
                "key" text not null unique,
                "count" integer not null,
                "lastRequest" bigint not null
            )`,
            `create index if not exists "session_userId_idx" on "session" ("userId")`,
            `create index if not exists "account_userId_idx" on "account" ("userId")`,
            `create index if not exists "verification_identifier_idx" on "verification" ("identifier")`,
            `create table if not exists "learner_profile" (
                "user_id" text not null primary key references "user" ("id") on delete cascade,
                "settings" jsonb not null,
                "corrections" jsonb not null,
                "content_overrides" jsonb not null,
                "confirmed_tools" jsonb not null,
                "last_rehearsal_at" text not null,
                "updated_at" timestamptz default CURRENT_TIMESTAMP not null
            )`,
            `create table if not exists "card_progress" (
                "user_id" text not null references "user" ("id") on delete cascade,
                "card_id" text not null,
                "progress" jsonb not null,
                "updated_at" timestamptz default CURRENT_TIMESTAMP not null,
                primary key ("user_id", "card_id")
            )`,
            `create table if not exists "review_log" (
                "id" bigint generated always as identity primary key,
                "user_id" text not null references "user" ("id") on delete cascade,
                "card_id" text not null,
                "reviewed_at" timestamptz not null,
                "grade" text not null,
                "hint_used" boolean not null,
                "detail" text not null,
                unique ("user_id", "card_id", "reviewed_at")
            )`,
        ],
    },
];
