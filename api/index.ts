import { handleApiRequest } from "../server/apiRouter.js";

// The Vercel Function behind every /api path (see the rewrites in vercel.json and server/apiRouter.ts).
export default {
    fetch(request: Request): Promise<Response> {
        return handleApiRequest(request, process.env);
    },
};
