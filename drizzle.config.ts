import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env.local itself; Node's built-in loader does (no dotenv dependency).
try {
  process.loadEnvFile(".env.local");
} catch {
  /* DATABASE_URL may come from the shell instead */
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
