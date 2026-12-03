"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { cobrancas, configFinanceiro, projetos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { hojeSP, textoParaCentavos } from "@/modules/projetos/formatar";
import { criarEntradaEntregaSeFaltar } from "../automacoes";
import { textoParaAliquota } from "../despesas-regras";
import { FORMAS_PAGAMENTO, TIPOS_COBRANCA } from "../regras";

export type ResultadoCobranca =
  | { ok: true; tokenRecibo?: string }
  | { ok: false; error: string };

const uuid = z.uuid();

function revalidar() {
  revalidatePath("/admin", "layout");
}

const erro = (error: string): ResultadoCobranca => ({ ok: false, error });

const valorObrigatorio = z.string().transform((v, ctx) => {
  const c = textoParaCentavos(v);
  if (c === "invalido" || c === null || c <= 0) {
    ctx.addIssue({
      code: "custom",
      message: "Informe um valor maior que zero.",
    });
    return z.NEVER;
  }
  return c;
});

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const dataOpcional = z
  .string()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.")
  .transform((v) => v || null);
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const cobrancaSchema = z.object({
  tipo: z.enum(TIPOS_COBRANCA),
  descricao: z.string().trim().min(1, "Descreva a cobrança.").max(160),
  valor: valorObrigatorio,
  vencimento: dataOpcional,
});

export type CobrancaInput = z.input<typeof cobrancaSchema>;

export async function criarCobranca(
  projetoId: string,
  input: CobrancaInput,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const p = cobrancaSchema.safeParse(input);
  if (!uuid.safeParse(projetoId).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  try {
    const [projeto] = await db
      .select({ moeda: projetos.moeda })
      .from(projetos)
      .where(eq(projetos.id, projetoId));
    if (!projeto) return erro("Projeto não encontrado.");
    await db.insert(cobrancas).values({
      projetoId,
      tipo: p.data.tipo,
      descricao: p.data.descricao,
      valorCentavos: p.data.valor,
      moeda: projeto.moeda,
      vencimento: p.data.vencimento,
    });
  } catch {
    return erro("Não foi possível criar a cobrança.");
  }
  revalidar();
  return { ok: true };
}

export async function salvarCobranca(
  id: string,
  input: Omit<CobrancaInput, "tipo">,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const p = cobrancaSchema.omit({ tipo: true }).safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  try {
    const r = await db
      .update(cobrancas)
      .set({
        descricao: p.data.descricao,
        valorCentavos: p.data.valor,
        vencimento: p.data.vencimento,
        atualizadoEm: new Date(),
      })
      .where(eq(cobrancas.id, id))
      .returning({ id: cobrancas.id });
    if (!r.length) return erro("Cobrança não encontrada.");
  } catch {
    return erro("Não foi possível salvar.");
  }
  revalidar();
  return { ok: true };
}

// Valor opcional em reais (recebido em dólar): vazio = ainda não sei quanto caiu na conta
const valorOpcional = z
  .string()
  .default("")
  .transform((v, ctx) => {
    const c = textoParaCentavos(v);
    if (c === null) return null;
    if (c === "invalido" || c <= 0) {
      ctx.addIssue({ code: "custom", message: "Valor em reais inválido." });
      return z.NEVER;
    }
    return c;
  });

const pagamentoSchema = z.object({
  pagoEm: data,
  formaPagamento: z.enum(FORMAS_PAGAMENTO),
  observacao: textoOpcional(500),
  valorRecebidoBrl: valorOpcional,
});

export type PagamentoInput = z.input<typeof pagamentoSchema>;

// Marca como paga e já emite o recibo: número da sequência e link secreto
export async function marcarPaga(
  id: string,
  input: PagamentoInput,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const p = pagamentoSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  if (p.data.pagoEm > hojeSP())
    return erro("A data do pagamento não pode ser no futuro.");
  try {
    const [atual] = await db
      .select({
        token: cobrancas.tokenRecibo,
        cancelada: cobrancas.canceladaEm,
      })
      .from(cobrancas)
      .where(eq(cobrancas.id, id));
    if (!atual) return erro("Cobrança não encontrada.");
    if (atual.cancelada)
      return erro("Reative a cobrança antes de marcar como paga.");
    const token = atual.token ?? randomBytes(24).toString("base64url");
    await db
      .update(cobrancas)
      .set({
        pagoEm: p.data.pagoEm,
        formaPagamento: p.data.formaPagamento,
        observacao: p.data.observacao,
        valorRecebidoBrlCentavos: p.data.valorRecebidoBrl,
        tokenRecibo: token,
        reciboNumero: sql`coalesce(${cobrancas.reciboNumero}, nextval('recibo_numero_seq')::int)`,
        atualizadoEm: new Date(),
      })
      .where(eq(cobrancas.id, id));
    revalidar();
    return { ok: true, tokenRecibo: token };
  } catch {
    return erro("Não foi possível marcar como paga.");
  }
}

// Desfaz um pagamento marcado por engano: o recibo deixa de abrir e o número não é reaproveitado
export async function desfazerPagamento(
  id: string,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Cobrança inválida.");
  try {
    await db
      .update(cobrancas)
      .set({
        pagoEm: null,
        formaPagamento: null,
        valorRecebidoBrlCentavos: null,
        tokenRecibo: null,
        reciboNumero: null,
        atualizadoEm: new Date(),
      })
      .where(eq(cobrancas.id, id));
  } catch {
    return erro("Não foi possível desfazer.");
  }
  revalidar();
  return { ok: true };
}

export async function cancelarCobranca(
  id: string,
  cancelar: boolean,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Cobrança inválida.");
  try {
    await db
      .update(cobrancas)
      .set({
        canceladaEm: cancelar ? new Date() : null,
        atualizadoEm: new Date(),
      })
      .where(
        cancelar
          ? and(eq(cobrancas.id, id), isNull(cobrancas.pagoEm))
          : eq(cobrancas.id, id),
      );
  } catch {
    return erro("Não foi possível mudar a cobrança.");
  }
  revalidar();
  return { ok: true };
}

// Só cobrança em aberto pode ser apagada; paga tem recibo e fica no histórico
export async function excluirCobranca(id: string): Promise<ResultadoCobranca> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Cobrança inválida.");
  try {
    const r = await db
      .delete(cobrancas)
      .where(and(eq(cobrancas.id, id), isNull(cobrancas.pagoEm)))
      .returning({ id: cobrancas.id });
    if (!r.length)
      return erro(
        "Cobrança paga não pode ser excluída. Desfaça o pagamento antes.",
      );
  } catch {
    return erro("Não foi possível excluir.");
  }
  revalidar();
  return { ok: true };
}

const nfseSchema = z.object({
  numero: textoOpcional(40),
  url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
      "O link precisa começar com https://.",
    )
    .transform((v) => v || null),
});

export async function salvarNfse(
  id: string,
  input: z.input<typeof nfseSchema>,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const p = nfseSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  try {
    await db
      .update(cobrancas)
      .set({
        nfseNumero: p.data.numero,
        nfseUrl: p.data.url,
        atualizadoEm: new Date(),
      })
      .where(eq(cobrancas.id, id));
  } catch {
    return erro("Não foi possível salvar a nota.");
  }
  revalidar();
  return { ok: true };
}

export async function gerarEntradaEntrega(
  projetoId: string,
  percentual: number,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const pct = z.number().int().min(0).max(100).safeParse(percentual);
  if (!uuid.safeParse(projetoId).success || !pct.success)
    return erro("Percentual entre 0 e 100.");
  try {
    const [p] = await db
      .select({ valor: projetos.valorCentavos })
      .from(projetos)
      .where(eq(projetos.id, projetoId));
    if (!p) return erro("Projeto não encontrado.");
    if (!p.valor) return erro("Preencha o valor do projeto em Dados antes.");
    const criou = await criarEntradaEntregaSeFaltar(
      projetoId,
      hojeSP(),
      pct.data,
    );
    if (!criou) return erro("Este projeto já tem entrada ou entrega.");
  } catch {
    return erro("Não foi possível gerar as cobranças.");
  }
  revalidar();
  return { ok: true };
}

const configSchema = z.object({
  emissorNome: z
    .string()
    .trim()
    .min(1, "Informe o nome que vai no recibo.")
    .max(120),
  emissorDocumento: textoOpcional(30),
  emissorCidade: textoOpcional(80),
  emissorEndereco: textoOpcional(300),
  emissorRepresentante: textoOpcional(120),
  emissorEmail: textoOpcional(120),
  emissorWhatsapp: textoOpcional(20),
  chavePix: textoOpcional(120),
  percentualEntrada: z.coerce
    .number()
    .int()
    .min(0, "Entre 0 e 100.")
    .max(100, "Entre 0 e 100."),
  // "6" ou "6,00" → 600 (centésimos de %); vazio = não estimar imposto
  aliquotaImposto: z
    .string()
    .default("")
    .transform((v, ctx) => {
      const a = textoParaAliquota(v);
      if (Number.isNaN(a)) {
        ctx.addIssue({ code: "custom", message: "Alíquota entre 0 e 50%." });
        return z.NEVER;
      }
      return a;
    }),
});

export async function salvarConfigFinanceiro(
  input: z.input<typeof configSchema>,
): Promise<ResultadoCobranca> {
  await requireAdmin();
  const p = configSchema.safeParse(input);
  if (!p.success)
    return erro(p.error.issues[0]?.message ?? "Campos inválidos.");
  try {
    await db
      .insert(configFinanceiro)
      .values({ id: 1, ...p.data, atualizadoEm: new Date() })
      .onConflictDoUpdate({
        target: configFinanceiro.id,
        set: { ...p.data, atualizadoEm: new Date() },
      });
  } catch {
    return erro("Não foi possível salvar.");
  }
  revalidar();
  return { ok: true };
}
