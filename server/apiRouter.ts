import { getAuth, type Auth } from "./auth.js";
import { ensureDatabaseSchema, getDatabasePool } from "./database.js";
import { InvalidProgressError, MAXIMUM_BODY_CHARACTERS, readProgressChanges } from "./progressValidation.js";
import { loadProgress, replaceProgress, saveProgressChanges } from "./progressStore.js";
import { findMissingSettings, hasGoogleSignIn, readServerConfig, type Environment, type ServerConfig } from "./serverConfig.js";
import type { ProgressResponse, ServerStatus } from "../src/account/progressTypes.js";
import type pg from "pg";

// The whole server: one function that answers every /api request.
//   /api/status    what this deployment offers (no sign-in needed)
//   /api/auth/...  sign-up, sign-in, sign-out, Google, password reset and account deletion (Better Auth)
//   /api/progress  the signed-in account's progress: GET loads it, POST saves changes, PUT replaces it

// vercel.json sends every /api path to this one function, adding the path as this query parameter.
export const ROUTE_PARAMETER = "apiRoute";

export function jsonResponse(status: number, body: unknown, extraHeaders?: Headers): Response {
    const headers = new Headers();
    if (extraHeaders !== undefined) {
        extraHeaders.forEach((value, name) => {
            headers.append(name, value);
        });
    }
    headers.set("content-type", "application/json; charset=utf-8");
    headers.set("cache-control", "no-store");
    return new Response(JSON.stringify(body), {
        status: status,
        headers: headers,
    });
}

// The path that was asked for, whether the platform passes the original URL or the rewritten one.
export function resolveRoutePath(requestUrl: URL): string {
    let routePath = requestUrl.pathname.replace(/\/+$/, "");
    if (routePath === "/api" || routePath === "") {
        const routeParameter = requestUrl.searchParams.get(ROUTE_PARAMETER);
        if (routeParameter !== null && routeParameter.length > 0) {
            routePath = "/api/" + routeParameter.replace(/^\/+/, "");
        }
    }
    return routePath;
}

// Rebuilds the request for Better Auth with the original path and without the routing parameter.
async function requestForPath(request: Request, requestUrl: URL, routePath: string): Promise<Request> {
    const hadRouteParameter = requestUrl.searchParams.has(ROUTE_PARAMETER);
    if (requestUrl.pathname === routePath && !hadRouteParameter) {
        return request;
    }
    const cleanUrl = new URL(requestUrl.toString());
    cleanUrl.pathname = routePath;
    cleanUrl.searchParams.delete(ROUTE_PARAMETER);
    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    return new Request(cleanUrl.toString(), {
        method: request.method,
        headers: request.headers,
        body: hasBody ? await request.arrayBuffer() : undefined,
    });
}

// Better Auth works out this site's address from the Host header. Browsers always send it; a
// request made some other way may not, so it is filled in from the address that was asked for.
function headersWithHost(request: Request): Headers {
    if (request.headers.has("host")) {
        return request.headers;
    }
    const headers = new Headers(request.headers);
    headers.set("host", new URL(request.url).host);
    return headers;
}

// Sign-in cookies are SameSite=Lax, so other sites cannot send them with a POST. As a second
// guard, a write must come from a page on this same host.
function isSameOriginWrite(headers: Headers): boolean {
    const origin = headers.get("origin");
    const host = headers.get("host");
    if (origin === null || host === null) {
        return origin === null;
    }
    try {
        return new URL(origin).host === host;
    } catch {
        return false;
    }
}

async function readJsonBody(request: Request): Promise<unknown> {
    const bodyText = await request.text();
    if (bodyText.length > MAXIMUM_BODY_CHARACTERS) {
        throw new InvalidProgressError("The request is too large.");
    }
    try {
        return JSON.parse(bodyText);
    } catch {
        throw new InvalidProgressError("The request is not valid JSON.");
    }
}

function createStatus(config: ServerConfig): ServerStatus {
    return {
        accountsReady: findMissingSettings(config).length === 0,
        googleSignIn: hasGoogleSignIn(config),
        passwordReset: config.mailServer !== null,
    };
}

async function handleProgressRequest(request: Request, auth: Auth, pool: pg.Pool): Promise<Response> {
    const headers = headersWithHost(request);
    const sessionResult = await auth.api.getSession({
        headers: headers,
        returnHeaders: true,
    });
    // Better Auth may refresh the sign-in cookies while reading the session; pass them on.
    const cookieHeaders = sessionResult.headers;
    const session = sessionResult.response;
    if (session === null) {
        return jsonResponse(401, { error: "signed-out" }, cookieHeaders);
    }
    const userId = session.user.id;

    if (request.method === "GET") {
        const storedProgress = await loadProgress(pool, userId);
        const progressResponse: ProgressResponse = {
            user: {
                id: userId,
                name: session.user.name,
                email: session.user.email,
                image: session.user.image === undefined ? null : session.user.image,
            },
            profile: storedProgress.profile,
            cards: storedProgress.cards,
            reviews: storedProgress.reviews,
        };
        return jsonResponse(200, progressResponse, cookieHeaders);
    }

    if (request.method === "POST" || request.method === "PUT") {
        if (!isSameOriginWrite(headers)) {
            return jsonResponse(403, { error: "wrong-origin" });
        }
        let changes;
        try {
            changes = readProgressChanges(await readJsonBody(request));
        } catch (readError) {
            if (readError instanceof InvalidProgressError) {
                return jsonResponse(400, { error: "invalid-progress", message: readError.message });
            }
            throw readError;
        }
        if (request.method === "PUT") {
            await replaceProgress(pool, userId, changes);
        } else {
            await saveProgressChanges(pool, userId, changes);
        }
        return jsonResponse(200, { saved: true }, cookieHeaders);
    }

    return jsonResponse(405, { error: "method-not-allowed" });
}

export async function handleApiRequest(request: Request, environment: Environment): Promise<Response> {
    const requestUrl = new URL(request.url);
    const routePath = resolveRoutePath(requestUrl);
    const config = readServerConfig(environment);

    if (routePath === "/api/status") {
        return jsonResponse(200, createStatus(config));
    }
    const isAuthRoute = routePath === "/api/auth" || routePath.startsWith("/api/auth/");
    if (!isAuthRoute && routePath !== "/api/progress") {
        return jsonResponse(404, { error: "not-found" });
    }
    const missingSettings = findMissingSettings(config);
    if (missingSettings.length > 0) {
        return jsonResponse(503, { error: "not-configured", missing: missingSettings });
    }

    try {
        const pool = getDatabasePool(config.databaseUrl);
        await ensureDatabaseSchema(pool);
        const auth = getAuth(config);
        if (isAuthRoute) {
            return await auth.handler(await requestForPath(request, requestUrl, routePath));
        }
        return await handleProgressRequest(request, auth, pool);
    } catch (serverError) {
        console.error(`The server failed on ${request.method} ${routePath}.`, serverError);
        return jsonResponse(500, { error: "server-error" });
    }
}
