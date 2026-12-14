"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { verificarEnvio } from "@/lib/anti-bot/verificar-envio";
import { registrarContato } from "@/modules/contatos/registrar-contato";
import {
  type PedidoInput,
  pedidoSchema,
} from "@/modules/pedidos/schemas/pedido";

export type EnviarPedidoResult =
  | { ok: true }
  | { ok: false; error: "invalid" | "fast" | "limit" | "blocked" | "send" };

// WhatsApp brasileiro sem o 55 na frente: o wa.me precisa do código do país
function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length <= 11 ? `55${digits}` : digits;
}

export async function enviarPedido(
  input: PedidoInput & { elapsed: number; trap: string; locale: string },
): Promise<EnviarPedidoResult> {
  const bloqueio = await verificarEnvio({
    formulario: "servicos",
    headers: await headers(),
    armadilha: input?.trap,
    decorridoMs: input?.elapsed,
  });
  // Finge sucesso para não ensinar o robô
  if (bloqueio === "armadilha") return { ok: true };
  if (bloqueio) return { ok: false, error: bloqueio };

  const parsed = pedidoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const data = parsed.data;
  // O aviso para o Victor sai sempre em português, venha o pedido de qual idioma vier
  const t = await getTranslations({
    locale: "pt-br",
    namespace: "Services.order",
  });
  // O orçamento, ao contrário, segue a moeda que a pessoa viu: R$ no PT, US$ no EN
  const locale = input.locale === "en" ? "en" : "pt-br";
  const tMoeda = await getTranslations({ locale, namespace: "Services.order" });

  const kindLabels = data.kinds.map((k) => t(`kinds.${k}`));
  const kinds = kindLabels.join(", ");
  const budget =
    data.budget === "exact"
      ? `${tMoeda("currency")} ${data.exactBudget}`
      : tMoeda(`budgets.${data.budget}`);
  const deadline =
    data.deadline === "date"
      ? data.deadlineDate.split("-").reverse().join("/")
      : t(`deadlines.${data.deadline}`);

  // Etiquetas automáticas: tipos de projeto, faixa de orçamento e prazo
  const etiquetas = [...kindLabels, budget, deadline];

  const { salvo, avisado } = await registrarContato({
    nome: data.name,
    email: data.email || null,
    whatsapp: normalizeWhatsapp(data.whatsapp),
    origem: "servicos",
    etiquetas,
    mensagem: data.about,
    detalhes: {
      tipos: kinds,
      orcamento: budget,
      prazo: deadline,
      idioma: locale === "en" ? "inglês" : "português",
    },
  });

  // Só dá erro se os dois falharem: salvo no banco OU avisado por e-mail já basta
  if (!salvo && !avisado) return { ok: false, error: "send" };
  return { ok: true };
}
