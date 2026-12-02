import { type Config } from "drizzle-kit";

process.loadEnvFile("../../apps/web/.env");

const url = process.env.DATABASE_URL;

if (!url) throw new Error("DATABASE_URL is not set");

export default {
  schema: "./src/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url,
  },
  tablesFilter: ["chaos_*"],
  out: "./drizzle",
} satisfies Config;
