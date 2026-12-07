import type { UploadRequest } from "./progressChanges";
import type { ProgressResponse, ServerStatus } from "./progressTypes";

// The app's own routes: /api/progress for the signed-in account's progress, /api/status for what
// this deployment offers.

export type ProgressLoadResult =
    | { kind: "ready"; response: ProgressResponse }
    | { kind: "signed-out" }
    | { kind: "not-configured"; missingSettings: string[] }
    | { kind: "failed" };

export type UploadResult = "saved" | "signed-out" | "failed";

// A browser sends at most 64 KB in requests that may outlive the page, so larger ones go normally.
const KEEPALIVE_BODY_LIMIT = 60 * 1024;

export async function loadAccountProgress(): Promise<ProgressLoadResult> {
    try {
        const response = await fetch("/api/progress", {
            credentials: "same-origin",
            cache: "no-store",
        });
        if (response.status === 401) {
            return { kind: "signed-out" };
        }
        if (response.status === 503) {
            const body = await response.json() as { missing?: string[] };
            return { kind: "not-configured", missingSettings: Array.isArray(body.missing) ? body.missing : [] };
        }
        if (!response.ok) {
            return { kind: "failed" };
        }
        return { kind: "ready", response: await response.json() as ProgressResponse };
    } catch {
        return { kind: "failed" };
    }
}

export async function sendUploadRequest(request: UploadRequest, isLeavingPage: boolean): Promise<UploadResult> {
    const body = JSON.stringify(request.changes);
    try {
        const response = await fetch("/api/progress", {
            method: request.method,
            credentials: "same-origin",
            headers: {
                "content-type": "application/json",
            },
            body: body,
            keepalive: isLeavingPage && body.length < KEEPALIVE_BODY_LIMIT,
        });
        if (response.status === 401) {
            return "signed-out";
        }
        if (!response.ok) {
            return "failed";
        }
        return "saved";
    } catch {
        return "failed";
    }
}

export async function loadServerStatus(): Promise<ServerStatus | null> {
    try {
        const response = await fetch("/api/status", {
            cache: "no-store",
        });
        if (!response.ok) {
            return null;
        }
        return await response.json() as ServerStatus;
    } catch {
        return null;
    }
}
