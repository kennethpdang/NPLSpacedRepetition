import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { apiDevServer } from "./server/viteApiPlugin.js";

export default defineConfig(({ mode }) => {
    // The /api routes read DATABASE_URL and the other settings from .env.local during `npm run dev`.
    const environment = {
        ...process.env,
        ...loadEnv(mode, process.cwd(), ""),
    };
    return {
        plugins: [react(), apiDevServer(environment)],
        test: {
            environment: "node",
            include: ["tests/**/*.test.ts"],
        },
    };
});
