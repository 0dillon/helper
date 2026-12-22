import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["tests/**/*.test.ts"], env: { HELPER_DB: ":memory:" } } });
