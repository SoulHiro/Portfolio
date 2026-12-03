import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  clientes,
  cobrancas,
  despesaRecorrencias,
  despesas,
  projetos,
} from "@/db/schema";
import { hojeSP } from "@/modules/projetos/formatar";
import { limitesDoMes, type ResumoMes, resumoDoMes } from "./despesas-regras";
import { buscarConfigFinanceiro } from "./queries";

// Valor em reais de uma linha: em real, o próprio valor; em dólar, o que entrou ou saiu da conta
const brlCobranca = sql<number>`case when ${cobrancas.moeda} = 'BRL' then ${cobrancas.valorCentavos} else ${cobrancas.valorRecebidoBrlCentavos} end`;
const brlDespesa = sql<number>`case when ${despesas.moeda} = 'BRL' then ${despesas.valorCentavos} else ${despesas.valorBrlCentavos} end`;

const mesCobranca = sql<string>`to_char(${cobrancas.pagoEm}, 'YYYY-MM')`;
const mesDespesa = sql<string>`to_char(${despesas.pagoEm}, 'YYYY-MM')`;

export interface MesFinanceiro extends ResumoMes {
  mes: string;
  // Recebido em dólar sem o valor em reais informado: fica fora do líquido até ser preenchido
  semConversao: number;
}

// Recebido, despesas e imposto de vários meses de uma vez (três consultas, não 3 × 12)
export async function serieFinanceira(
  meses: string[],
): Promise<MesFinanceiro[]> {
  if (meses.length === 0) return [];
  const de = limitesDoMes(meses[0]).inicio;
  const ate = limitesDoMes(meses[meses.length - 1]).fim;
  const [recebidos, gastos, impostos, config] = await Promise.all([
    db
      .select({
        mes: mesCobranca,
        recebido: sql<number>`coalesce(sum(${brlCobranca}), 0)::int`,
        semConversao: sql<number>`count(*) filter (where ${cobrancas.moeda} <> 'BRL' and ${cobrancas.valorRecebidoBrlCentavos} is null)::int`,
      })
      .from(cobrancas)
      .where(
        and(
          isNull(cobrancas.canceladaEm),
          gte(cobrancas.pagoEm, de),
          lte(cobrancas.pagoEm, ate),
        ),
      )
      .groupBy(mesCobranca),
    db
      .select({
        mes: mesDespesa,
        total: sql<number>`coalesce(sum(${brlDespesa}), 0)::int`,
      })
      .from(despesas)
      .where(
        and(
          ne(despesas.categoria, "impostos"),
          gte(despesas.pagoEm, de),
          lte(despesas.pagoEm, ate),
        ),
      )
      .groupBy(mesDespesa),
    // O DAS conta no mês de faturamento a que se refere (competência), pago ou ainda a pagar
    db
      .select({
        mes: despesas.competencia,
        total: sql<number>`coalesce(sum(${brlDespesa}), 0)::int`,
      })
      .from(despesas)
      .where(
        and(
          eq(despesas.categoria, "impostos"),
          isNotNull(despesas.competencia),
          gte(despesas.competencia, meses[0]),
          lte(despesas.competencia, meses[meses.length - 1]),
        ),
      )
      .groupBy(despesas.competencia),
    buscarConfigFinanceiro(),
  ]);
  return meses.map((mes) => {
    const r = recebidos.find((l) => l.mes === mes);
    const g = gastos.find((l) => l.mes === mes);
    const i = impostos.find((l) => l.mes === mes);
    return {
      mes,
      semConversao: r?.semConversao ?? 0,
      ...resumoDoMes({
        recebido: r?.recebido ?? 0,
        despesas: g?.total ?? 0,
        impostoReal: i ? i.total : null,
        aliquotaCentesimos: config.aliquotaImposto,
      }),
    };
  });
}

export interface Previsao {
  aReceber: number;
  aPagar: number;
}

// O que ainda deve entrar e sair até o fim do mês (inclui atrasados), só em reais
export async function previsaoDoMes(mes: string): Promise<Previsao> {
  const { fim } = limitesDoMes(mes);
  const [[receber], [pagar]] = await Promise.all([
    db
      .select({
        total: sql<number>`coalesce(sum(${cobrancas.valorCentavos}), 0)::int`,
      })
      .from(cobrancas)
      .where(
        and(
          isNull(cobrancas.pagoEm),
          isNull(cobrancas.canceladaEm),
          eq(cobrancas.moeda, "BRL"),
          lte(cobrancas.vencimento, fim),
        ),
      ),
    db
      .select({
        total: sql<number>`coalesce(sum(${despesas.valorCentavos}), 0)::int`,
      })
      .from(despesas)
      .where(
        and(
          isNull(despesas.pagoEm),
          eq(despesas.moeda, "BRL"),
          ne(despesas.categoria, "impostos"),
          lte(despesas.vencimento, fim),
        ),
      ),
  ]);
  return { aReceber: receber?.total ?? 0, aPagar: pagar?.total ?? 0 };
}

// Quanto foi para cada categoria no mês (pago no mês, inclusive o DAS)
export async function gastosPorCategoria(mes: string) {
  const { inicio, fim } = limitesDoMes(mes);
  return db
    .select({
      categoria: despesas.categoria,
      total: sql<number>`coalesce(sum(${brlDespesa}), 0)::int`,
      lancamentos: count(),
    })
    .from(despesas)
    .where(and(gte(despesas.pagoEm, inicio), lte(despesas.pagoEm, fim)))
    .groupBy(despesas.categoria)
    .orderBy(desc(sql`2`));
}

const camposDespesa = {
  id: despesas.id,
  descricao: despesas.descricao,
  categoria: despesas.categoria,
  valorCentavos: despesas.valorCentavos,
  moeda: despesas.moeda,
  valorBrlCentavos: despesas.valorBrlCentavos,
  vencimento: despesas.vencimento,
  pagoEm: despesas.pagoEm,
  formaPagamento: despesas.formaPagamento,
  competencia: despesas.competencia,
  comprovanteUrl: despesas.comprovanteUrl,
  observacao: despesas.observacao,
  recorrenciaId: despesas.recorrenciaId,
  projetoId: despesas.projetoId,
  projetoNome: projetos.nome,
};

export type LinhaDespesa = Awaited<ReturnType<typeof listarDespesas>>[number];

export const ABAS_DESPESAS = [
  { id: "a_pagar", label: "A pagar" },
  { id: "pagas", label: "Pagas no mês" },
  { id: "recorrentes", label: "Recorrentes" },
] as const;
export type AbaDespesas = (typeof ABAS_DESPESAS)[number]["id"];

export async function listarDespesas(aba: "a_pagar" | "pagas", mes: string) {
  const q = db
    .select(camposDespesa)
    .from(despesas)
    .leftJoin(projetos, eq(projetos.id, despesas.projetoId));
  if (aba === "a_pagar")
    return q
      .where(isNull(despesas.pagoEm))
      .orderBy(
        sql`${despesas.vencimento} asc nulls last`,
        asc(despesas.criadoEm),
      );
  const { inicio, fim } = limitesDoMes(mes);
  return q
    .where(and(gte(despesas.pagoEm, inicio), lte(despesas.pagoEm, fim)))
    .orderBy(desc(despesas.pagoEm), desc(despesas.criadoEm));
}

export async function contarDespesas(mes: string) {
  const { inicio, fim } = limitesDoMes(mes);
  const hoje = hojeSP();
  const [[aPagar], [pagas], [recorrentes]] = await Promise.all([
    db
      .select({
        n: count(),
        atrasadas: sql<number>`count(*) filter (where ${despesas.vencimento} < ${hoje})::int`,
      })
      .from(despesas)
      .where(isNull(despesas.pagoEm)),
    db
      .select({ n: count() })
      .from(despesas)
      .where(and(gte(despesas.pagoEm, inicio), lte(despesas.pagoEm, fim))),
    db
      .select({ n: count() })
      .from(despesaRecorrencias)
      .where(eq(despesaRecorrencias.pausada, false)),
  ]);
  return {
    a_pagar: aPagar?.n ?? 0,
    atrasadas: aPagar?.atrasadas ?? 0,
    pagas: pagas?.n ?? 0,
    recorrentes: recorrentes?.n ?? 0,
  };
}

export async function listarRecorrencias() {
  return db
    .select({
      id: despesaRecorrencias.id,
      descricao: despesaRecorrencias.descricao,
      categoria: despesaRecorrencias.categoria,
      valorCentavos: despesaRecorrencias.valorCentavos,
      moeda: despesaRecorrencias.moeda,
      frequencia: despesaRecorrencias.frequencia,
      dia: despesaRecorrencias.dia,
      mes: despesaRecorrencias.mes,
      inicio: despesaRecorrencias.inicio,
      fim: despesaRecorrencias.fim,
      pausada: despesaRecorrencias.pausada,
      observacao: despesaRecorrencias.observacao,
      projetoId: despesaRecorrencias.projetoId,
      projetoNome: projetos.nome,
    })
    .from(despesaRecorrencias)
    .leftJoin(projetos, eq(projetos.id, despesaRecorrencias.projetoId))
    .orderBy(
      asc(despesaRecorrencias.pausada),
      asc(despesaRecorrencias.descricao),
    );
}

export type LinhaRecorrencia = Awaited<
  ReturnType<typeof listarRecorrencias>
>[number];

// Projetos para o seletor "despesa de um projeto"
export async function projetosParaDespesa() {
  return db
    .select({
      id: projetos.id,
      nome: projetos.nome,
      cliente: sql<string>`coalesce(${clientes.empresa}, ${clientes.nome})`,
    })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .orderBy(asc(projetos.nome));
}

export type OpcaoProjeto = Awaited<
  ReturnType<typeof projetosParaDespesa>
>[number];

// Margem do projeto: recebido (em reais) − despesas pagas dele
export async function margemDoProjeto(projetoId: string) {
  const [[r], [d], lista] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${brlCobranca}), 0)::int` })
      .from(cobrancas)
      .where(
        and(
          eq(cobrancas.projetoId, projetoId),
          isNotNull(cobrancas.pagoEm),
          isNull(cobrancas.canceladaEm),
        ),
      ),
    db
      .select({ total: sql<number>`coalesce(sum(${brlDespesa}), 0)::int` })
      .from(despesas)
      .where(
        and(eq(despesas.projetoId, projetoId), isNotNull(despesas.pagoEm)),
      ),
    db
      .select(camposDespesa)
      .from(despesas)
      .leftJoin(projetos, eq(projetos.id, despesas.projetoId))
      .where(eq(despesas.projetoId, projetoId))
      .orderBy(
        sql`coalesce(${despesas.pagoEm}, ${despesas.vencimento}) desc nulls last`,
      ),
  ]);
  const recebido = r?.total ?? 0;
  const gasto = d?.total ?? 0;
  return { recebido, gasto, margem: recebido - gasto, despesas: lista };
}
