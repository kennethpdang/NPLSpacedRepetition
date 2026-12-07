import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

// During `npm run dev`, answers /api requests with the same code the Vercel Function runs,
// so sign-in and saving progress work on your computer too (see the README for the database).

type Environment = Record<string, string | undefined>;

interface ApiModule {
    handleApiRequest: (request: Request, environment: Environment) => Promise<Response>;
}

function isApiPath(path: string): boolean {
    return path === "/api" || path.startsWith("/api/") || path.startsWith("/api?");
}

function readRequestBody(incoming: IncomingMessage): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        incoming.on("data", (chunk: Buffer) => {
            chunks.push(chunk);
        });
        incoming.on("end", () => {
            resolve(Buffer.concat(chunks));
        });
        incoming.on("error", reject);
    });
}

async function toWebRequest(incoming: IncomingMessage): Promise<Request> {
    const host = incoming.headers.host === undefined ? "localhost" : incoming.headers.host;
    const path = incoming.url === undefined ? "/" : incoming.url;
    const headers = new Headers();
    const headerNames = Object.keys(incoming.headers);
    for (let nameIndex = 0; nameIndex < headerNames.length; nameIndex++) {
        const headerName = headerNames[nameIndex];
        const headerValue = incoming.headers[headerName];
        if (Array.isArray(headerValue)) {
            for (let valueIndex = 0; valueIndex < headerValue.length; valueIndex++) {
                headers.append(headerName, headerValue[valueIndex]);
            }
        } else if (headerValue !== undefined) {
            headers.set(headerName, headerValue);
        }
    }
    const method = incoming.method === undefined ? "GET" : incoming.method;
    const hasBody = method !== "GET" && method !== "HEAD";
    return new Request(`http://${host}${path}`, {
        method: method,
        headers: headers,
        body: hasBody ? new Uint8Array(await readRequestBody(incoming)) : undefined,
    });
}

async function sendWebResponse(response: Response, outgoing: ServerResponse): Promise<void> {
    outgoing.statusCode = response.status;
    response.headers.forEach((headerValue, headerName) => {
        if (headerName !== "set-cookie") {
            outgoing.setHeader(headerName, headerValue);
        }
    });
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) {
        outgoing.setHeader("set-cookie", cookies);
    }
    outgoing.end(Buffer.from(await response.arrayBuffer()));
}

export function apiDevServer(environment: Environment): Plugin {
    return {
        name: "npl-trainer-api",
        configureServer(server) {
            server.middlewares.use((incoming, outgoing, next) => {
                if (incoming.url === undefined || !isApiPath(incoming.url)) {
                    next();
                    return;
                }
                const handleRequest = async (): Promise<void> => {
                    const apiModule = await server.ssrLoadModule("/server/apiRouter.ts") as unknown as ApiModule;
                    const response = await apiModule.handleApiRequest(await toWebRequest(incoming), environment);
                    await sendWebResponse(response, outgoing);
                };
                handleRequest().catch(next);
            });
        },
    };
}
