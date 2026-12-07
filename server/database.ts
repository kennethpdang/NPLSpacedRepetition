import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";
import { DATABASE_MIGRATIONS, MIGRATION_TABLE_STATEMENT } from "./databaseSchema.js";

// One connection pool per server instance, shared by sign-in and progress.
// A Vercel function instance serves many requests, so the pool and the schema check
// are made once and reused.

// Any fixed number: it names the lock that lets only one instance create tables at a time.
const SCHEMA_LOCK_KEY = 7316402;

let sharedPool: pg.Pool | null = null;
let sharedPoolUrl = "";
let schemaReady: Promise<void> | null = null;

export function getDatabasePool(databaseUrl: string): pg.Pool {
    if (sharedPool === null || sharedPoolUrl !== databaseUrl) {
        sharedPool = new pg.Pool({
            connectionString: databaseUrl,
            max: 5,
            idleTimeoutMillis: 5000,
            connectionTimeoutMillis: 15000,
        });
        sharedPoolUrl = databaseUrl;
        // Lets Vercel close idle connections before it pauses the instance.
        attachDatabasePool(sharedPool);
        sharedPool.on("error", (poolError) => {
            console.error("An idle database connection failed.", poolError);
        });
        schemaReady = null;
    }
    return sharedPool;
}

// Runs every migration this database has not had yet, one server instance at a time.
export async function applyMigrations(pool: pg.Pool): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query("begin");
        await client.query("select pg_advisory_xact_lock($1)", [SCHEMA_LOCK_KEY]);
        await client.query(MIGRATION_TABLE_STATEMENT);
        const appliedResult = await client.query<{ version: number }>(`select "version" from "app_schema_migration"`);
        const appliedVersions = new Set<number>();
        for (let rowIndex = 0; rowIndex < appliedResult.rows.length; rowIndex++) {
            appliedVersions.add(Number(appliedResult.rows[rowIndex].version));
        }
        for (let migrationIndex = 0; migrationIndex < DATABASE_MIGRATIONS.length; migrationIndex++) {
            const migration = DATABASE_MIGRATIONS[migrationIndex];
            if (appliedVersions.has(migration.version)) {
                continue;
            }
            for (let statementIndex = 0; statementIndex < migration.statements.length; statementIndex++) {
                await client.query(migration.statements[statementIndex]);
            }
            await client.query(`insert into "app_schema_migration" ("version") values ($1)`, [migration.version]);
        }
        await client.query("commit");
    } catch (migrationError) {
        await client.query("rollback").catch(() => {
            return undefined;
        });
        throw migrationError;
    } finally {
        client.release();
    }
}

// Creates any missing tables. Safe to call on every request: after the first success it does nothing.
export function ensureDatabaseSchema(pool: pg.Pool): Promise<void> {
    if (schemaReady === null) {
        schemaReady = applyMigrations(pool).catch((migrationError: unknown) => {
            schemaReady = null;
            throw migrationError;
        });
    }
    return schemaReady;
}
