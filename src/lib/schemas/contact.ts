import { z } from "zod";

// As mensagens são chaves de tradução (Contact.form.errors.*):
// o mesmo esquema valida no navegador (PT/EN) e na rota /api/contact
export const contactSchema = z.object({
  subject: z.string().trim().min(1, "subject"),
  name: z.string().optional().default(""),
  email: z.email("email"),
  message: z.string().trim().min(10, "message"),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
