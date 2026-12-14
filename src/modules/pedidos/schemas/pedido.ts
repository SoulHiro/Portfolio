import { z } from "zod";
import { pareceTexto } from "@/lib/anti-bot/regras";

export const PROJECT_KINDS = [
  "site",
  "store",
  "system",
  "automation",
  "other",
] as const;

export const BUDGETS = [
  "upTo1500",
  "1500to3000",
  "3000to6000",
  "over6000",
  "exact",
] as const;

export const DEADLINES = ["urgent", "normal", "relaxed", "date"] as const;

// As mensagens de erro são chaves de tradução (Services.order.errors.*),
// assim o mesmo esquema serve no cliente (PT/EN) e na Server Action.
export const pedidoSchema = z
  .object({
    name: z.string().trim().min(2, "name").max(80, "name"),
    whatsapp: z
      .string()
      .refine((v) => /^\d{10,13}$/.test(v.replace(/\D/g, "")), "whatsapp"),
    email: z.union([z.literal(""), z.email("email").max(254, "email")]),
    kinds: z.array(z.enum(PROJECT_KINDS)).min(1, "kinds"),
    about: z
      .string()
      .trim()
      .min(20, "about")
      .max(2000, "aboutLong")
      .refine(pareceTexto, "about"),
    budget: z.enum(BUDGETS, { error: "budget" }),
    exactBudget: z.string().trim(),
    deadline: z.enum(DEADLINES, { error: "deadline" }),
    deadlineDate: z.string(),
    consent: z.literal(true, { error: "consent" }),
  })
  .superRefine((v, ctx) => {
    if (v.budget === "exact" && !/^\d[\d.,]{0,11}$/.test(v.exactBudget)) {
      ctx.addIssue({
        code: "custom",
        path: ["exactBudget"],
        message: "exactBudget",
      });
    }
    if (v.deadline === "date") {
      // Comparação de texto AAAA-MM-DD: só datas a partir de amanhã
      const today = new Date().toISOString().slice(0, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(v.deadlineDate) ||
        v.deadlineDate <= today
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["deadlineDate"],
          message: "deadlineDate",
        });
      }
    }
  });

export type PedidoInput = z.input<typeof pedidoSchema>;
export type PedidoData = z.output<typeof pedidoSchema>;
