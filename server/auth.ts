import { waitUntil } from "@vercel/functions";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getDatabasePool } from "./database.js";
import { sendPasswordResetEmail } from "./mailer.js";
import { hasGoogleSignIn, type ServerConfig } from "./serverConfig.js";

// Sign-in with Better Auth: email and password for any address, and Google when its keys are set.
// Sessions, accounts and hashed passwords live in the same Postgres database as progress.

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_DAY = 24 * 60 * SECONDS_PER_MINUTE;

export function createAuthOptions(config: ServerConfig): BetterAuthOptions {
    const mailServer = config.mailServer;
    const options: BetterAuthOptions = {
        appName: "NPL Trainer",
        secret: config.authSecret,
        basePath: "/api/auth",
        baseURL: {
            allowedHosts: config.allowedHosts,
            protocol: config.usesHttps ? "https" : "http",
        },
        database: getDatabasePool(config.databaseUrl),
        emailAndPassword: {
            enabled: true,
            minPasswordLength: 8,
            maxPasswordLength: 128,
            autoSignIn: true,
            requireEmailVerification: false,
            resetPasswordTokenExpiresIn: 60 * SECONDS_PER_MINUTE,
            revokeSessionsOnPasswordReset: true,
            sendResetPassword: mailServer === null ? undefined : async (resetRequest) => {
                await sendPasswordResetEmail(mailServer, {
                    toAddress: resetRequest.user.email,
                    personName: resetRequest.user.name,
                    resetUrl: resetRequest.url,
                });
            },
        },
        socialProviders: hasGoogleSignIn(config) ? {
            google: {
                clientId: config.googleClientId,
                clientSecret: config.googleClientSecret,
                prompt: "select_account",
            },
        } : {},
        // Every check reads the session from the database (no cookie cache), so signing out,
        // a password reset or deleting the account takes effect at once on every device.
        session: {
            expiresIn: 30 * SECONDS_PER_DAY,
            updateAge: SECONDS_PER_DAY,
        },
        user: {
            deleteUser: {
                enabled: true,
            },
        },
        // Kept in the database, since each server instance has its own memory. The limits are per
        // network address and allow for a group signing up together on one Wi-Fi at a training.
        rateLimit: {
            enabled: true,
            storage: "database",
            window: SECONDS_PER_MINUTE,
            max: 100,
            customRules: {
                "/sign-in/email": { window: SECONDS_PER_MINUTE, max: 20 },
                "/sign-up/email": { window: 10 * SECONDS_PER_MINUTE, max: 40 },
                "/request-password-reset": { window: 10 * SECONDS_PER_MINUTE, max: 5 },
            },
        },
        // Errors before the sign-in page is known (such as a broken Google sign-in) go back to it.
        onAPIError: {
            errorURL: "/sign-in",
        },
        advanced: {
            // Vercel sets these to the visitor's address and replaces whatever the browser sent,
            // so rate limits count each visitor separately.
            ipAddress: {
                ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"],
            },
            useSecureCookies: config.usesHttps,
            backgroundTasks: config.usesHttps ? { handler: waitUntil } : undefined,
        },
        telemetry: {
            enabled: false,
        },
    };
    return options;
}

function createAuth(config: ServerConfig) {
    return betterAuth(createAuthOptions(config));
}

export type Auth = ReturnType<typeof createAuth>;

let sharedAuth: Auth | null = null;
let sharedAuthConfig: ServerConfig | null = null;

export function getAuth(config: ServerConfig): Auth {
    if (sharedAuth === null || sharedAuthConfig === null || JSON.stringify(sharedAuthConfig) !== JSON.stringify(config)) {
        sharedAuth = createAuth(config);
        sharedAuthConfig = config;
    }
    return sharedAuth;
}
