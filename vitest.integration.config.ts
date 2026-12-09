import { defineConfig } from "vitest/config";
import path from "node:path";

// Pruebas contra una base de datos real (Postgres + PostgREST con supabase_schema.sql aplicado). Ver src/integration/README.md
export default defineConfig({
  test: { environment: "jsdom", globals: true, include: ["src/integration/**/*.int.ts"], testTimeout: 30000, hookTimeout: 30000, fileParallelism: false },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
