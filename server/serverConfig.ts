import { createHmac } from "node:crypto";

// Everything the server reads from its environment, in one place.
//
// Required: a Postgres database. Vercel's Neon integration sets DATABASE_URL; POSTGRES_URL also works.
// Optional: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET turn on "Continue with Google".
// Optional: SMTP_USER and SMTP_PASSWORD (a Gmail address and an app password, or any SMTP server
// with SMTP_HOST and SMTP_PORT) turn on "Forgot password?" emails.
// Optional: BETTER_AUTH_SECRET signs sign-in cookies. Without it, a secret is derived from the
// database address, which the deployment already keeps secret.
// Optional: APP_HOSTS, a comma-separated list of extra domains the app is served from.

export interface MailServerConfig {
    host: string;
    port: number;
    user: string;
    password: string;
    fromAddress: string;
}

export interface ServerConfig {
    databaseUrl: string;
    authSecret: string;
    googleClientId: string;
    googleClientSecret: string;
    mailServer: MailServerConfig | null;
    allowedHosts: string[];
    usesHttps: boolean;
}

export type Environment = Record<string, string | undefined>;

const DEFAULT_SMTP_HOST = "smtp.gmail.com";
const DEFAULT_SMTP_PORT = 465;
const DERIVED_SECRET_LABEL = "npl-trainer-auth-secret";

function readText(environment: Environment, name: string): string {
    const value = environment[name];
    if (value === undefined) {
        return "";
    }
    return value.trim();
}

function readDatabaseUrl(environment: Environment): string {
    const databaseUrl = readText(environment, "DATABASE_URL");
    if (databaseUrl.length > 0) {
        return databaseUrl;
    }
    return readText(environment, "POSTGRES_URL");
}

function readAuthSecret(environment: Environment, databaseUrl: string): string {
    const configuredSecret = readText(environment, "BETTER_AUTH_SECRET");
    if (configuredSecret.length > 0) {
        return configuredSecret;
    }
    if (databaseUrl.length === 0) {
        return "";
    }
    return createHmac("sha256", databaseUrl).update(DERIVED_SECRET_LABEL).digest("base64url");
}

function readMailServer(environment: Environment): MailServerConfig | null {
    const user = readText(environment, "SMTP_USER");
    const password = readText(environment, "SMTP_PASSWORD");
    if (user.length === 0 || password.length === 0) {
        return null;
    }
    const host = readText(environment, "SMTP_HOST");
    const portText = readText(environment, "SMTP_PORT");
    const port = Number.parseInt(portText, 10);
    const fromAddress = readText(environment, "EMAIL_FROM");
    return {
        host: host.length > 0 ? host : DEFAULT_SMTP_HOST,
        port: Number.isNaN(port) ? DEFAULT_SMTP_PORT : port,
        user: user,
        // Google shows app passwords in groups of four letters; the spaces are not part of it.
        password: password.replace(/\s+/g, ""),
        fromAddress: fromAddress.length > 0 ? fromAddress : `NPL Trainer <${user}>`,
    };
}

function isLocalDevelopment(environment: Environment): boolean {
    return readText(environment, "VERCEL") !== "1" || readText(environment, "VERCEL_ENV") === "development";
}

function addHost(hosts: string[], host: string): void {
    const cleanedHost = host.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase();
    if (cleanedHost.length > 0 && !hosts.includes(cleanedHost)) {
        hosts.push(cleanedHost);
    }
}

// Only this deployment's own domains are trusted, never a wildcard such as *.vercel.app:
// a trusted host is also accepted as a place to send people after signing in or resetting a password.
export function readAllowedHosts(environment: Environment): string[] {
    const hosts: string[] = [];
    const vercelHostNames = ["VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_BRANCH_URL", "VERCEL_URL"];
    for (let nameIndex = 0; nameIndex < vercelHostNames.length; nameIndex++) {
        addHost(hosts, readText(environment, vercelHostNames[nameIndex]));
    }
    const extraHosts = readText(environment, "APP_HOSTS").split(",");
    for (let hostIndex = 0; hostIndex < extraHosts.length; hostIndex++) {
        addHost(hosts, extraHosts[hostIndex]);
    }
    if (isLocalDevelopment(environment)) {
        addHost(hosts, "localhost:*");
        addHost(hosts, "127.0.0.1:*");
    }
    return hosts;
}

export function readServerConfig(environment: Environment): ServerConfig {
    const databaseUrl = readDatabaseUrl(environment);
    return {
        databaseUrl: databaseUrl,
        authSecret: readAuthSecret(environment, databaseUrl),
        googleClientId: readText(environment, "GOOGLE_CLIENT_ID"),
        googleClientSecret: readText(environment, "GOOGLE_CLIENT_SECRET"),
        mailServer: readMailServer(environment),
        allowedHosts: readAllowedHosts(environment),
        usesHttps: !isLocalDevelopment(environment),
    };
}

export function hasGoogleSignIn(config: ServerConfig): boolean {
    return config.googleClientId.length > 0 && config.googleClientSecret.length > 0;
}

// Settings that must be present before anyone can sign in.
export function findMissingSettings(config: ServerConfig): string[] {
    const missingSettings: string[] = [];
    if (config.databaseUrl.length === 0) {
        missingSettings.push("DATABASE_URL");
    }
    return missingSettings;
}
