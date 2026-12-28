import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL saknas. Se .env.example.");
  }
  const client = postgres(url, {
    // prepare: false krävs mot Neons pooler (PgBouncer i transaktionsläge).
    prepare: false,
    // Sekunder. Standard är 30, för länge för den som väntar med mobilen.
    // Tiden räcker ändå för att Neon ska hinna vakna från noll.
    connect_timeout: 10,
    // Sekunder. Oanvända anslutningar stängs, så att en vilande instans inte
    // håller dem öppna mot poolern.
    idle_timeout: 20,
    // Varje instans på Vercel har en egen pool. Deltagarvyn kör fyra frågor
    // parallellt, så fem räcker.
    max: 5,
  });
  return drizzle(client, { schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;

// Återanvänder anslutningen när Next.js laddar om moduler i dev.
const globalForDb = globalThis as typeof globalThis & { blindprovatDb?: Db };

export const db = globalForDb.blindprovatDb ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.blindprovatDb = db;
}
