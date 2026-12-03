"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { despesaRecorrencias, despesas, projetos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { MOEDAS } from "@/modules/projetos/constantes";
import { hojeSP, textoParaCentavos } from "@/modules/projetos/formatar";
import { gerarDespesasRecorrentesDoDia } from "../automacoes";
import { CATEGORIAS_DESPESA, FREQUENCIAS, mesValido } from "../despesas-regras";
import { FORMAS_PAGAMENTO } from "../regras";

export type ResultadoDespesa = { ok: true } | { ok: false; error: string };

const erro = (error: string): ResultadoDespesa => ({ ok: false, error });
const uuid = z.uuid();

function revalidar() {
  revalidatePath("/admin", "layout");
}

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

const dataOpcional = z
  .string()
  .default("")
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.")
  .transform((v) => v || null);

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .default("")
    .transform((v) => v || null);

const projetoOpcional = z
  .string()
  .default("")
  .refine((v) => v === "" || uuid.safeParse(v).success, "Projeto inválido.")
  .transform((v) => v || null);

const urlOpcional = z
  .string()
  .trim()
  .max(500)
  .default("")
  .refine(
    (v) => v === "" || /^https?:\/\//.test(v),
    "O comprovante precisa ser um link (https://…).",
  )
  .transform((v) => v || null);

const despesaSchema = z
  .object({
    descricao: z.string().trim().min(1, "Descreva a despesa.").max(160),
    categoria: z.enum(CATEGORIAS_DESPESA),
    valor: valorObrigatorio,
    moeda: z.enum(MOEDAS).default("BRL"),
    valorBrl: valorOpcional,
    vencimento: dataOpcional,
    // Preenchido = já paga
    pagoEm: dataOpcional,
    formaPagamento: z
      .string()
      .default("")
      .transform((v) =>
        (FORMAS_PAGAMENTO as readonly string[]).includes(v)
          ? (v as (typeof FORMAS_PAGAMENTO)[number])
          : null,
      ),
    // DAS: mês de faturamento a que se refere ("AAAA-MM")
    competencia: z
      .string()
      .default("")
      .refine((v) => v === "" || mesValido(v), "Mês de referência inválido.")
      .transform((v) => v || null),
    projetoId: projetoOpcional,
    comprovanteUrl: urlOpcional,
    observacao: textoOpcional(500),
  })
  .superRefine((d, ctx) => {
    if (d.pagoEm && d.pagoEm > hojeSP())
      ctx.addIssue({
        code: "custom",
        message: "A data do pagamento não pode ser no futuro.",
      });
    if (!d.pagoEm && !d.vencimento)
      ctx.addIssue({
        code: "custom",
        message: "Informe quando vence ou a data em que foi paga.",
      });
    if (d.categoria === "impostos" && !d.competencia)
      ctx.addIssue({
        code: "custom",
        message: "No imposto, diga a que mês de faturamento ele se refere.",
      });
  });

export type DespesaInput = z.input<typeof despesaSchema>;

async function projetoExiste(id: string | null) {
  if (!id) return true;
  const [p] = await db
    .select({ id: projetos.id })
    .from(projetos)
    .where(eq(projetos.id, id));
  return !!p;
}

function valores(d: z.output<typeof despesaSchema>) {
  return {
    descricao: d.descricao,
    categoria: d.categoria,
    valorCentavos: d.valor,
    moeda: d.moeda,
    // Em real não existe "valor em reais" à parte
    valorBrlCentavos: d.moeda === "BRL" ? null : d.valorBrl,
    vencimento: d.vencimento,
    pagoEm: d.pagoEm,
    formaPagamento: d.pagoEm ? d.formaPagamento : null,
    competencia: d.competencia,
    projetoId: d.projetoId,
    comprovanteUrl: d.comprovanteUrl,
    observacao: d.observacao,
  };
}

export async function criarDespesa(
  input: DespesaInput,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  const p = despesaSchema.safeParse(input);
  if (!p.success)
    return erro(p.error.issues[0]?.message ?? "Campos inválidos.");
  if (!(await projetoExiste(p.data.projetoId)))
    return erro("Projeto não encontrado.");
  try {
    await db.insert(despesas).values(valores(p.data));
  } catch {
    return erro("Não foi possível lançar a despesa.");
  }
  revalidar();
  return { ok: true };
}

export async function salvarDespesa(
  id: string,
  input: DespesaInput,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  const p = despesaSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  if (!(await projetoExiste(p.data.projetoId)))
    return erro("Projeto não encontrado.");
  try {
    const r = await db
      .update(despesas)
      .set({ ...valores(p.data), atualizadoEm: new Date() })
      .where(eq(despesas.id, id))
      .returning({ id: despesas.id });
    if (!r.length) return erro("Despesa não encontrada.");
  } catch {
    return erro("Não foi possível salvar.");
  }
  revalidar();
  return { ok: true };
}

const pagamentoSchema = z.object({
  pagoEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  formaPagamento: z.enum(FORMAS_PAGAMENTO),
  valorBrl: valorOpcional,
  comprovanteUrl: urlOpcional,
});

export type PagamentoDespesaInput = z.input<typeof pagamentoSchema>;

export async function pagarDespesa(
  id: string,
  input: PagamentoDespesaInput,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  const p = pagamentoSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  if (p.data.pagoEm > hojeSP())
    return erro("A data do pagamento não pode ser no futuro.");
  try {
    const [atual] = await db
      .select({ moeda: despesas.moeda, comprovante: despesas.comprovanteUrl })
      .from(despesas)
      .where(eq(despesas.id, id));
    if (!atual) return erro("Despesa não encontrada.");
    await db
      .update(despesas)
      .set({
        pagoEm: p.data.pagoEm,
        formaPagamento: p.data.formaPagamento,
        valorBrlCentavos: atual.moeda === "BRL" ? null : p.data.valorBrl,
        comprovanteUrl: p.data.comprovanteUrl ?? atual.comprovante,
        atualizadoEm: new Date(),
      })
      .where(eq(despesas.id, id));
  } catch {
    return erro("Não foi possível marcar como paga.");
  }
  revalidar();
  return { ok: true };
}

// Pagou por engano: volta para "a pagar"
export async function desfazerPagamentoDespesa(
  id: string,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Despesa inválida.");
  try {
    await db
      .update(despesas)
      .set({ pagoEm: null, formaPagamento: null, atualizadoEm: new Date() })
      .where(eq(despesas.id, id));
  } catch {
    return erro("Não foi possível desfazer.");
  }
  revalidar();
  return { ok: true };
}

export async function excluirDespesa(id: string): Promise<ResultadoDespesa> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Despesa inválida.");
  try {
    await db.delete(despesas).where(eq(despesas.id, id));
  } catch {
    return erro("Não foi possível excluir.");
  }
  revalidar();
  return { ok: true };
}

const recorrenciaSchema = z
  .object({
    descricao: z.string().trim().min(1, "Descreva a despesa.").max(160),
    categoria: z.enum(CATEGORIAS_DESPESA),
    valor: valorObrigatorio,
    moeda: z.enum(MOEDAS).default("BRL"),
    frequencia: z.enum(FREQUENCIAS),
    dia: z.coerce
      .number()
      .int()
      .min(1, "Dia entre 1 e 31.")
      .max(31, "Dia entre 1 e 31."),
    mes: z.coerce.number().int().min(0).max(12).default(0),
    inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de início inválida."),
    fim: dataOpcional,
    projetoId: projetoOpcional,
    observacao: textoOpcional(500),
  })
  .superRefine((d, ctx) => {
    if (d.frequencia === "anual" && !d.mes)
      ctx.addIssue({
        code: "custom",
        message: "Escolha o mês da cobrança anual.",
      });
    if (d.fim && d.fim < d.inicio)
      ctx.addIssue({ code: "custom", message: "O fim vem antes do início." });
  });

export type RecorrenciaInput = z.input<typeof recorrenciaSchema>;

function valoresRecorrencia(d: z.output<typeof recorrenciaSchema>) {
  return {
    descricao: d.descricao,
    categoria: d.categoria,
    valorCentavos: d.valor,
    moeda: d.moeda,
    frequencia: d.frequencia,
    dia: d.dia,
    mes: d.frequencia === "anual" ? d.mes : null,
    inicio: d.inicio,
    fim: d.fim,
    projetoId: d.projetoId,
    observacao: d.observacao,
  };
}

// Cria e já lança a ocorrência que estiver dentro dos 7 dias (não espera o cron de amanhã)
export async function criarRecorrencia(
  input: RecorrenciaInput,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  const p = recorrenciaSchema.safeParse(input);
  if (!p.success)
    return erro(p.error.issues[0]?.message ?? "Campos inválidos.");
  if (!(await projetoExiste(p.data.projetoId)))
    return erro("Projeto não encontrado.");
  try {
    await db.insert(despesaRecorrencias).values(valoresRecorrencia(p.data));
    await gerarDespesasRecorrentesDoDia(hojeSP());
  } catch {
    return erro("Não foi possível criar a recorrência.");
  }
  revalidar();
  return { ok: true };
}

// Mudar a recorrência vale para as próximas; as despesas já lançadas ficam como estão
export async function salvarRecorrencia(
  id: string,
  input: RecorrenciaInput,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  const p = recorrenciaSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success)
    return erro(p.error?.issues[0]?.message ?? "Campos inválidos.");
  if (!(await projetoExiste(p.data.projetoId)))
    return erro("Projeto não encontrado.");
  try {
    const r = await db
      .update(despesaRecorrencias)
      .set({ ...valoresRecorrencia(p.data), atualizadoEm: new Date() })
      .where(eq(despesaRecorrencias.id, id))
      .returning({ id: despesaRecorrencias.id });
    if (!r.length) return erro("Recorrência não encontrada.");
    await gerarDespesasRecorrentesDoDia(hojeSP());
  } catch {
    return erro("Não foi possível salvar.");
  }
  revalidar();
  return { ok: true };
}

export async function pausarRecorrencia(
  id: string,
  pausada: boolean,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Recorrência inválida.");
  try {
    await db
      .update(despesaRecorrencias)
      .set({ pausada, atualizadoEm: new Date() })
      .where(eq(despesaRecorrencias.id, id));
    if (!pausada) await gerarDespesasRecorrentesDoDia(hojeSP());
  } catch {
    return erro("Não foi possível mudar.");
  }
  revalidar();
  return { ok: true };
}

// Encerrar = parar de gerar a partir de hoje; nada do que já foi lançado é apagado
export async function encerrarRecorrencia(
  id: string,
): Promise<ResultadoDespesa> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return erro("Recorrência inválida.");
  try {
    await db
      .update(despesaRecorrencias)
      .set({ fim: hojeSP(), pausada: true, atualizadoEm: new Date() })
      .where(eq(despesaRecorrencias.id, id));
  } catch {
    return erro("Não foi possível encerrar.");
  }
  revalidar();
  return { ok: true };
}
