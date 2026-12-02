import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Driver HTTP do Neon: cada consulta é uma requisição, ideal para funções serverless
export const db = drizzle(neon(process.env.DATABASE_URL ?? ""), { schema });
