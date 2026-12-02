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
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { clientes, cobrancas, configFinanceiro, projetos } from "@/db/schema";
import type { Moeda } from "@/modules/projetos/constantes";
import { hojeSP } from "@/modules/projetos/formatar";

export async function buscarConfigFinanceiro() {
  const [config] = await db
    .select()
    .from(configFinanceiro)
    .where(eq(configFinanceiro.id, 1));
  if (config) return config;
  // A migração cria a linha; isto só cobre um banco recriado à mão
  const [nova] = await db
    .insert(configFinanceiro)
    .values({ id: 1 })
    .onConflictDoNothing()
    .returning();
  return (
    nova ??
    (
      await db.select().from(configFinanceiro).where(eq(configFinanceiro.id, 1))
    )[0]
  );
}

const campos = {
  id: cobrancas.id,
  tipo: cobrancas.tipo,
  descricao: cobrancas.descricao,
  competencia: cobrancas.competencia,
  valorCentavos: cobrancas.valorCentavos,
  moeda: cobrancas.moeda,
  vencimento: cobrancas.vencimento,
  pagoEm: cobrancas.pagoEm,
  formaPagamento: cobrancas.formaPagamento,
  observacao: cobrancas.observacao,
  canceladaEm: cobrancas.canceladaEm,
  reciboNumero: cobrancas.reciboNumero,
  tokenRecibo: cobrancas.tokenRecibo,
  nfseNumero: cobrancas.nfseNumero,
  nfseUrl: cobrancas.nfseUrl,
  projetoId: projetos.id,
  projetoNome: projetos.nome,
  clienteId: clientes.id,
  clienteNome: clientes.nome,
  clienteEmpresa: clientes.empresa,
  clienteWhatsapp: clientes.whatsapp,
  precisaNota: clientes.precisaNota,
};

export type LinhaCobranca = Awaited<
  ReturnType<typeof cobrancasDoProjeto>
>[number];

function base() {
  return db
    .select(campos)
    .from(cobrancas)
    .innerJoin(projetos, eq(projetos.id, cobrancas.projetoId))
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId));
}

const emAberto = and(isNull(cobrancas.pagoEm), isNull(cobrancas.canceladaEm));

export const ABAS_FINANCEIRO = [
  { id: "a_vencer", label: "A vencer" },
  { id: "atrasadas", label: "Atrasadas" },
  { id: "pagas", label: "Pagas" },
] as const;
export type AbaFinanceiro = (typeof ABAS_FINANCEIRO)[number]["id"];

function filtroDaAba(aba: AbaFinanceiro, hoje: string) {
  switch (aba) {
    case "a_vencer":
      return and(
        emAberto,
        or(isNull(cobrancas.vencimento), gte(cobrancas.vencimento, hoje)),
      );
    case "atrasadas":
      return and(emAberto, lt(cobrancas.vencimento, hoje));
    case "pagas":
      return and(isNotNull(cobrancas.pagoEm), isNull(cobrancas.canceladaEm));
  }
}

export async function listarCobrancas(aba: AbaFinanceiro) {
  const hoje = hojeSP();
  const q = base().where(filtroDaAba(aba, hoje));
  if (aba === "pagas")
    return q
      .orderBy(desc(cobrancas.pagoEm), desc(cobrancas.reciboNumero))
      .limit(200);
  // Sem vencimento (entrega esperando o site ir para o ar) fica no fim
  return q.orderBy(
    sql`${cobrancas.vencimento} asc nulls last`,
    asc(cobrancas.criadoEm),
  );
}

export async function contarAbasFinanceiro(): Promise<
  Record<AbaFinanceiro, number>
> {
  const hoje = hojeSP();
  const [aVencer, atrasadas, pagas] = await Promise.all(
    (["a_vencer", "atrasadas", "pagas"] as const).map((aba) =>
      db.select({ n: count() }).from(cobrancas).where(filtroDaAba(aba, hoje)),
    ),
  );
  return {
    a_vencer: aVencer[0]?.n ?? 0,
    atrasadas: atrasadas[0]?.n ?? 0,
    pagas: pagas[0]?.n ?? 0,
  };
}

export async function cobrancasDoProjeto(projetoId: string) {
  return base()
    .where(eq(cobrancas.projetoId, projetoId))
    .orderBy(
      sql`${cobrancas.vencimento} asc nulls last`,
      asc(cobrancas.criadoEm),
    );
}

export interface ResumoMoeda {
  moeda: Moeda;
  aReceberMes: number;
  recebidoMes: number;
  emAtraso: number;
  atrasadas: number;
  mrr: number;
  mensalidadesAtivas: number;
}

// Os quatro números do topo, separados por moeda (real e dólar não se somam)
export async function resumoFinanceiro(): Promise<ResumoMoeda[]> {
  const hoje = hojeSP();
  const inicioMes = `${hoje.slice(0, 7)}-01`;
  const [ano, mes] = hoje.split("-").map(Number);
  const fimMes = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);

  const [abertas, pagas, mensalidades] = await Promise.all([
    db
      .select({
        moeda: cobrancas.moeda,
        // A receber no mês inclui o que já está atrasado: é dinheiro que deveria entrar
        aReceberMes: sql<number>`coalesce(sum(${cobrancas.valorCentavos}) filter (where ${cobrancas.vencimento} <= ${fimMes}), 0)::int`,
        emAtraso: sql<number>`coalesce(sum(${cobrancas.valorCentavos}) filter (where ${cobrancas.vencimento} < ${hoje}), 0)::int`,
        atrasadas: sql<number>`count(*) filter (where ${cobrancas.vencimento} < ${hoje})::int`,
      })
      .from(cobrancas)
      .where(emAberto)
      .groupBy(cobrancas.moeda),
    db
      .select({
        moeda: cobrancas.moeda,
        recebidoMes: sql<number>`coalesce(sum(${cobrancas.valorCentavos}), 0)::int`,
      })
      .from(cobrancas)
      .where(
        and(
          isNull(cobrancas.canceladaEm),
          gte(cobrancas.pagoEm, inicioMes),
          lte(cobrancas.pagoEm, fimMes),
        ),
      )
      .groupBy(cobrancas.moeda),
    db
      .select({
        moeda: projetos.moeda,
        mrr: sql<number>`coalesce(sum(${projetos.mensalidadeCentavos}), 0)::int`,
        total: count(),
      })
      .from(projetos)
      .where(
        and(
          eq(projetos.etapa, "manutencao"),
          isNotNull(projetos.mensalidadeCentavos),
        ),
      )
      .groupBy(projetos.moeda),
  ]);

  const moedas = new Set<Moeda>(["BRL"]);
  for (const l of [...abertas, ...pagas, ...mensalidades]) moedas.add(l.moeda);
  return [...moedas].map((moeda) => {
    const a = abertas.find((l) => l.moeda === moeda);
    const p = pagas.find((l) => l.moeda === moeda);
    const m = mensalidades.find((l) => l.moeda === moeda);
    return {
      moeda,
      aReceberMes: a?.aReceberMes ?? 0,
      emAtraso: a?.emAtraso ?? 0,
      atrasadas: a?.atrasadas ?? 0,
      recebidoMes: p?.recebidoMes ?? 0,
      mrr: m?.mrr ?? 0,
      mensalidadesAtivas: m?.total ?? 0,
    };
  });
}

const TOKEN = /^[A-Za-z0-9_-]{32}$/;

// Recibo público: só o que vai no papel
export async function buscarRecibo(token: string) {
  if (!TOKEN.test(token)) return null;
  const [linha] = await db
    .select({
      numero: cobrancas.reciboNumero,
      tipo: cobrancas.tipo,
      descricao: cobrancas.descricao,
      competencia: cobrancas.competencia,
      valorCentavos: cobrancas.valorCentavos,
      moeda: cobrancas.moeda,
      pagoEm: cobrancas.pagoEm,
      formaPagamento: cobrancas.formaPagamento,
      projetoNome: projetos.nome,
      clienteNome: clientes.nome,
      clienteEmpresa: clientes.empresa,
      clienteCidade: clientes.cidade,
    })
    .from(cobrancas)
    .innerJoin(projetos, eq(projetos.id, cobrancas.projetoId))
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(
      and(
        eq(cobrancas.tokenRecibo, token),
        isNotNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
      ),
    )
    .limit(1);
  if (!linha?.pagoEm || linha.numero == null) return null;
  const config = await buscarConfigFinanceiro();
  return {
    ...linha,
    pagoEm: linha.pagoEm,
    numero: linha.numero,
    emissor: config,
  };
}
