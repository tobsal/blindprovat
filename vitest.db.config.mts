import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tester mot en riktig, migrerad databas (DATABASE_URL). Körs med npm run test:db.
// I CI sätts variabeln som miljövariabel. En variabel som redan är satt går före
// värdet i .env.local.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.db.test.ts"],
    // Filerna delar databas, så de körs en i taget.
    fileParallelism: false,
  },
});
