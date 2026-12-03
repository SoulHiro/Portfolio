import "server-only";
import { and, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  cobrancas,
  configFinanceiro,
  despesaRecorrencias,
  despesas,
  projetos,
} from "@/db/schema";
import { despesaRecorrenteParaGerar } from "./despesas-regras";
import {
  dividirEntradaEntrega,
  mensalidadeParaGerar,
  nomeCompetencia,
  somarDiasUteis,
} from "./regras";

// Coisas que o financeiro faz sozinho: chamadas pela mudança de etapa e pelo cron diário.

// Projeto fechou (saiu da proposta) e tem valor: nascem a entrada e a entrega.
// Se já existe entrada ou entrega (mesmo cancelada), não mexe: você já decidiu à mão.
export async function criarEntradaEntregaSeFaltar(
  projetoId: string,
  hoje: string,
  percentual?: number,
): Promise<boolean> {
  const [p] = await db
    .select({ valor: projetos.valorCentavos, moeda: projetos.moeda })
    .from(projetos)
    .where(eq(projetos.id, projetoId));
  if (!p?.valor) return false;

  const [existe] = await db
    .select({ id: cobrancas.id })
    .from(cobrancas)
    .where(
      and(
        eq(cobrancas.projetoId, projetoId),
        inArray(cobrancas.tipo, ["entrada", "entrega"]),
      ),
    )
    .limit(1);
  if (existe) return false;

  let pct = percentual;
  if (pct === undefined) {
    const [config] = await db
      .select({ pct: configFinanceiro.percentualEntrada })
      .from(configFinanceiro)
      .where(eq(configFinanceiro.id, 1));
    pct = config?.pct ?? 50;
  }
  const { entrada, entrega } = dividirEntradaEntrega(p.valor, pct);
  const linhas = [
    entrada > 0 && {
      projetoId,
      tipo: "entrada" as const,
      descricao: pct === 100 ? "Pagamento do projeto" : `Entrada (${pct}%)`,
      valorCentavos: entrada,
      moeda: p.moeda,
      vencimento: hoje,
    },
    entrega > 0 && {
      projetoId,
      tipo: "entrega" as const,
      descricao: pct === 0 ? "Pagamento na entrega" : `Entrega (${100 - pct}%)`,
      valorCentavos: entrega,
      moeda: p.moeda,
      // Vence quando o projeto for para o ar
      vencimento: null,
    },
  ].filter((l) => l !== false);
  if (linhas.length) await db.insert(cobrancas).values(linhas);
  return linhas.length > 0;
}

// Projeto foi para o ar: a entrega que esperava esse momento passa a vencer hoje
export async function vencerEntrega(projetoId: string, hoje: string) {
  await db
    .update(cobrancas)
    .set({ vencimento: hoje, atualizadoEm: new Date() })
    .where(
      and(
        eq(cobrancas.projetoId, projetoId),
        eq(cobrancas.tipo, "entrega"),
        isNull(cobrancas.vencimento),
        isNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
      ),
    );
}

// Cron diário: cria a mensalidade dos projetos em manutenção 7 dias antes de vencer.
// O índice único (projeto, competência) garante que rodar duas vezes não duplica.
export async function gerarMensalidadesDoDia(hoje: string): Promise<number> {
  const ativos = await db
    .select({
      id: projetos.id,
      valor: projetos.mensalidadeCentavos,
      moeda: projetos.moeda,
      dia: projetos.diaVencimento,
      entregueEm: projetos.entregueEm,
    })
    .from(projetos)
    .where(
      and(
        eq(projetos.etapa, "manutencao"),
        gt(projetos.mensalidadeCentavos, 0),
        isNotNull(projetos.diaVencimento),
      ),
    );

  let criadas = 0;
  for (const p of ativos) {
    if (!p.valor || !p.dia) continue;
    const alvo = mensalidadeParaGerar(hoje, p.dia, p.entregueEm);
    if (!alvo) continue;
    const r = await db
      .insert(cobrancas)
      .values({
        projetoId: p.id,
        tipo: "mensalidade",
        descricao: `Mensalidade de ${nomeCompetencia(alvo.competencia)}`,
        competencia: alvo.competencia,
        valorCentavos: p.valor,
        moeda: p.moeda,
        vencimento: alvo.vencimento,
      })
      .onConflictDoNothing({
        target: [cobrancas.projetoId, cobrancas.competencia],
        where: sql`${cobrancas.competencia} is not null`,
      })
      .returning({ id: cobrancas.id });
    criadas += r.length;
  }
  return criadas;
}

// Aprovação da entrega (contrato 3.2 b): o saldo e as parcelas "na aprovação" vencem em 3 dias úteis
export async function vencerNaAprovacao(projetoId: string, hoje: string) {
  await db
    .update(cobrancas)
    .set({ vencimento: somarDiasUteis(hoje, 3), atualizadoEm: new Date() })
    .where(
      and(
        eq(cobrancas.projetoId, projetoId),
        isNull(cobrancas.vencimento),
        isNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
      ),
    );
}

// Publicar exige entrada e saldo pagos (contrato 3.2 b e 3.7)
export async function saldoEmAberto(projetoId: string): Promise<number> {
  const linhas = await db
    .select({ id: cobrancas.id })
    .from(cobrancas)
    .where(
      and(
        eq(cobrancas.projetoId, projetoId),
        inArray(cobrancas.tipo, ["entrada", "entrega"]),
        isNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
      ),
    );
  return linhas.length;
}

// Cron diário: lança "a pagar" as despesas recorrentes 7 dias antes de vencer.
// O índice único (recorrência, competência) garante que rodar duas vezes não duplica.
export async function gerarDespesasRecorrentesDoDia(
  hoje: string,
): Promise<number> {
  const ativas = await db
    .select()
    .from(despesaRecorrencias)
    .where(eq(despesaRecorrencias.pausada, false));

  let criadas = 0;
  for (const r of ativas) {
    const alvo = despesaRecorrenteParaGerar(hoje, r);
    if (!alvo) continue;
    const linha = await db
      .insert(despesas)
      .values({
        descricao: r.descricao,
        categoria: r.categoria,
        valorCentavos: r.valorCentavos,
        moeda: r.moeda,
        vencimento: alvo.vencimento,
        competencia: alvo.competencia,
        projetoId: r.projetoId,
        recorrenciaId: r.id,
      })
      .onConflictDoNothing({
        target: [despesas.recorrenciaId, despesas.competencia],
        where: sql`${despesas.recorrenciaId} is not null`,
      })
      .returning({ id: despesas.id });
    criadas += linha.length;
  }
  return criadas;
}
