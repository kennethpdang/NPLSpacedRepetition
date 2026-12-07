// Talks to the sign-in routes under /api/auth, which Better Auth answers on the server.
// Each is a plain JSON request on this same site, so the sign-in cookie comes and goes with it.

const AUTH_BASE_PATH = "/api/auth";

export interface AuthErrorLike {
    code?: string;
    message?: string;
    status?: number;
}

export interface AuthResult {
    error: AuthErrorLike | null;
}

interface AuthResponse extends AuthResult {
    body: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function postToAuth(path: string, requestBody: Record<string, unknown>): Promise<AuthResponse> {
    try {
        const response = await fetch(AUTH_BASE_PATH + path, {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "content-type": "application/json",
            },
            body: JSON.stringify(requestBody),
        });
        let responseBody: unknown = null;
        try {
            responseBody = await response.json();
        } catch {
            responseBody = null;
        }
        const body = isRecord(responseBody) ? responseBody : {};
        if (!response.ok) {
            return {
                body: body,
                error: {
                    status: response.status,
                    code: typeof body.code === "string" ? body.code : undefined,
                    message: typeof body.message === "string" ? body.message : undefined,
                },
            };
        }
        return { body: body, error: null };
    } catch {
        // No answer at all: offline, or the server could not be reached.
        return { body: {}, error: {} };
    }
}

async function postWithoutBody(path: string, requestBody: Record<string, unknown>): Promise<AuthResult> {
    const response = await postToAuth(path, requestBody);
    return { error: response.error };
}

export function signUpWithEmail(name: string, email: string, password: string): Promise<AuthResult> {
    return postWithoutBody("/sign-up/email", {
        name: name,
        email: email,
        password: password,
    });
}

export function signInWithEmail(email: string, password: string): Promise<AuthResult> {
    return postWithoutBody("/sign-in/email", {
        email: email,
        password: password,
        rememberMe: true,
    });
}

// Asks the server for Google's sign-in address and goes there. Google sends the learner back to
// /api/auth/callback/google, which signs them in and continues to nextPath (or the sign-in page
// with an error code).
export async function startGoogleSignIn(nextPath: string): Promise<AuthResult> {
    const response = await postToAuth("/sign-in/social", {
        provider: "google",
        callbackURL: nextPath,
        newUserCallbackURL: nextPath,
        errorCallbackURL: "/sign-in",
        disableRedirect: true,
    });
    if (response.error !== null) {
        return { error: response.error };
    }
    if (typeof response.body.url !== "string") {
        return { error: {} };
    }
    window.location.assign(response.body.url);
    return { error: null };
}

export function requestPasswordReset(email: string): Promise<AuthResult> {
    return postWithoutBody("/request-password-reset", {
        email: email,
        redirectTo: "/reset-password",
    });
}

export function resetPassword(newPassword: string, token: string): Promise<AuthResult> {
    return postWithoutBody("/reset-password", {
        newPassword: newPassword,
        token: token,
    });
}

export function signOut(): Promise<AuthResult> {
    return postWithoutBody("/sign-out", {});
}

// Deletes the signed-in account and, with it, all its progress. A password account must give its
// password; a Google account must have signed in within the last day.
export function deleteAccount(password: string): Promise<AuthResult> {
    return postWithoutBody("/delete-user", password.length > 0 ? { password: password } : {});
}

// Better Auth's error codes, in words a learner can act on.
const ERROR_MESSAGES: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check them and try again.",
    USER_ALREADY_EXISTS: "There's already an account with this email. Sign in instead.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "There's already an account with this email. Sign in instead.",
    PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
    PASSWORD_TOO_LONG: "Use at most 128 characters for your password.",
    INVALID_EMAIL: "That doesn't look like an email address.",
    VALIDATION_ERROR: "Check the email address and password, then try again.",
    INVALID_PASSWORD: "That password isn't right.",
    INVALID_TOKEN: "This link has expired or was already used. Ask for a new one.",
    SESSION_EXPIRED: "For your safety, sign out and sign in again, then try once more.",
    CREDENTIAL_ACCOUNT_NOT_FOUND: "This account signs in with Google, so it has no password. Leave the password empty.",
    account_not_linked: "This email already has an account with a password. Sign in with your email and password.",
    unable_to_link_account: "That Google account couldn't be connected. Sign in with your email and password.",
    email_does_not_match: "That Google account uses a different email address than this account.",
    account_already_linked_to_different_user: "That Google account already belongs to another account here.",
    access_denied: "Google sign-in was cancelled.",
    state_mismatch: "Google sign-in took too long or was started in another tab. Try again.",
};

export function describeAuthError(error: AuthErrorLike | null | undefined): string {
    if (error === null || error === undefined) {
        return "";
    }
    if (error.status === 429) {
        return "Too many tries. Wait a minute, then try again.";
    }
    if (error.code !== undefined && ERROR_MESSAGES[error.code] !== undefined) {
        return ERROR_MESSAGES[error.code];
    }
    if (error.status === 503) {
        return "Accounts aren't set up on this site yet.";
    }
    if (error.message !== undefined && error.message.length > 0) {
        return error.message;
    }
    return "Something went wrong. Check your connection and try again.";
}
