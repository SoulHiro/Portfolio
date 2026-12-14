import { z } from "zod";
import { pareceTexto } from "@/lib/anti-bot/regras";

// As mensagens são chaves de tradução (Contact.form.errors.*):
// o mesmo esquema valida no navegador (PT/EN) e na rota /api/contact
export const contactSchema = z.object({
  subject: z.string().trim().min(1, "subject").max(120, "subjectLong"),
  email: z.email("email").max(254, "email"),
  message: z
    .string()
    .trim()
    .min(10, "message")
    .max(4000, "messageLong")
    .refine(pareceTexto, "messageWords"),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
