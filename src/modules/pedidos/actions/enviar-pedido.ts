"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Resend } from "resend";
import { PedidoNotification } from "@/emails/pedido-notification";
import { type PedidoInput, pedidoSchema } from "@/modules/pedidos/schemas/pedido";

const FROM = "Victor M. Santos <contato@victormts.dev>";
const TO = "contato@victormts.dev";

export type EnviarPedidoResult =
  | { ok: true }
  | { ok: false; error: "invalid" | "fast" | "limit" | "send" };

// Limite em memória por instância (melhor esforço no serverless), igual ao /api/contact
const ipStore = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 3;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipStore.get(ip);
  if (!entry || now > entry.resetAt) {
    ipStore.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (entry.count >= MAX_PER_WINDOW) return true;
  entry.count += 1;
  return false;
}

// WhatsApp brasileiro sem o 55 na frente: o wa.me precisa do código do país
function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length <= 11 ? `55${digits}` : digits;
}

export async function enviarPedido(
  input: PedidoInput & { _t: number; _trap: string; locale: string },
): Promise<EnviarPedidoResult> {
  // Honeypot: robô preenche, gente não. Finge sucesso para não ensinar o robô.
  if (input._trap) return { ok: true };

  if (!input._t || Date.now() - input._t < 4000) {
    return { ok: false, error: "fast" };
  }

  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown";
  if (isRateLimited(ip)) return { ok: false, error: "limit" };

  const parsed = pedidoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const data = parsed.data;
  // O aviso para o Victor sai sempre em português, venha o pedido de qual idioma vier
  const t = await getTranslations({ locale: "pt-br", namespace: "Services.order" });
  // O orçamento, ao contrário, segue a moeda que a pessoa viu: R$ no PT, US$ no EN
  const locale = input.locale === "en" ? "en" : "pt-br";
  const tMoeda = await getTranslations({ locale, namespace: "Services.order" });

  const kinds = data.kinds.map((k) => t(`kinds.${k}`)).join(", ");
  const budget =
    data.budget === "exact"
      ? `${tMoeda("currency")} ${data.exactBudget}`
      : tMoeda(`budgets.${data.budget}`);
  const deadline =
    data.deadline === "date"
      ? data.deadlineDate.split("-").reverse().join("/")
      : t(`deadlines.${data.deadline}`);

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: FROM,
      to: TO,
      ...(data.email ? { replyTo: data.email } : {}),
      subject: `[Pedido] ${kinds} — ${data.name}`,
      react: PedidoNotification({
        name: data.name,
        whatsapp: normalizeWhatsapp(data.whatsapp),
        email: data.email,
        kinds,
        budget,
        deadline,
        about: data.about,
        locale: input.locale,
      }),
    });
    if (error) return { ok: false, error: "send" };
    return { ok: true };
  } catch {
    return { ok: false, error: "send" };
  }
}
