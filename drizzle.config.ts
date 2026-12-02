import { defineConfig } from "drizzle-kit";

// O drizzle-kit não lê o .env.local sozinho: rode com `pnpm db:push` (usa --env-file)
export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
