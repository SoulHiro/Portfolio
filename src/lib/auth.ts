import "server-only";
import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as schema from "@/db/schema";

// Só estes e-mails do GitHub entram no painel (lista na variável ADMIN_EMAILS)
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

export const auth = betterAuth({
  appName: "Painel victormts.dev",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID ?? "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 dias
    updateAge: 60 * 60 * 24, // renova uma vez por dia de uso
  },
  rateLimit: { enabled: true, window: 60, max: 20 },
  databaseHooks: {
    user: {
      create: {
        // Barra a conta antes de existir: login com qualquer outro GitHub não cria usuário
        before: async (newUser) => {
          if (!isAdminEmail(newUser.email)) {
            throw new APIError("FORBIDDEN", { message: "Acesso restrito." });
          }
          return { data: newUser };
        },
      },
    },
    session: {
      create: {
        // Segunda barreira: se a lista mudar, um usuário antigo também deixa de entrar
        before: async (newSession, ctx) => {
          const found = await ctx?.context.internalAdapter.findUserById(
            newSession.userId,
          );
          if (!isAdminEmail(found?.email)) {
            throw new APIError("FORBIDDEN", { message: "Acesso restrito." });
          }
          return { data: newSession };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

// Usar no topo de toda página e Server Action do painel
export async function requireAdmin(): Promise<Session> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isAdminEmail(session.user.email)) redirect("/admin/entrar");
  return session;
}
