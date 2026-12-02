import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  clientes,
  contatos,
  type Etapa,
  modelosProjeto,
  projetoEventos,
  projetoSprints,
  projetos,
  projetoTarefas,
  type TipoProjeto,
} from "@/db/schema";
import { EM_ANDAMENTO, NO_AR } from "./constantes";
import { hojeSP } from "./formatar";

export const ABAS_PROJETO = [
  "andamento",
  "no-ar",
  "pausados",
  "cancelados",
  "todos",
] as const;
export type AbaProjeto = (typeof ABAS_PROJETO)[number];

const ETAPAS_DA_ABA: Record<AbaProjeto, readonly Etapa[] | null> = {
  andamento: EM_ANDAMENTO,
  "no-ar": NO_AR,
  pausados: ["pausado"],
  cancelados: ["cancelado"],
  todos: null,
};

// Progresso da checklist calculado no banco, sem buscar as tarefas uma a uma.
// Nomes escritos por extenso: sem join, o Drizzle tira o nome da tabela e "id" apontaria para a subconsulta
const tarefasTotal = sql<number>`(select count(*)::int from projeto_tarefas pt where pt.projeto_id = "projetos"."id")`;
const tarefasFeitas = sql<number>`(select count(*)::int from projeto_tarefas pt where pt.projeto_id = "projetos"."id" and pt.feita)`;

export async function listarProjetos(aba: AbaProjeto, busca?: string) {
  const etapas = ETAPAS_DA_ABA[aba];
  const termo = busca?.trim();
  const filtros = [
    etapas ? inArray(projetos.etapa, [...etapas]) : undefined,
    termo
      ? or(
          ilike(projetos.nome, `%${termo}%`),
          ilike(clientes.nome, `%${termo}%`),
          ilike(clientes.empresa, `%${termo}%`),
        )
      : undefined,
  ].filter(Boolean);
  // Primeira tarefa da checklist ainda não feita: "o que fazer agora" sem abrir o projeto
  const proximaTarefa = sql<
    string | null
  >`(select titulo from projeto_tarefas pt where pt.projeto_id = "projetos"."id" and not pt.feita order by pt.ordem, pt.criado_em limit 1)`;

  const linhas = await db
    .select({
      projeto: projetos,
      clienteNome: clientes.nome,
      clienteEmpresa: clientes.empresa,
      tarefasTotal,
      tarefasFeitas,
      proximaTarefa,
    })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(projetos.atualizadoEm))
    .limit(300);

  // Em andamento: atrasados e prazos mais próximos primeiro; sem prazo vai para o fim
  if (aba === "andamento") {
    linhas.sort((a, b) => {
      const pa = a.projeto.prazo ?? "9999-12-31";
      const pb = b.projeto.prazo ?? "9999-12-31";
      return pa.localeCompare(pb);
    });
  }
  return linhas;
}

export async function contarPorAba(): Promise<Record<AbaProjeto, number>> {
  const rows = await db
    .select({ etapa: projetos.etapa, total: count() })
    .from(projetos)
    .groupBy(projetos.etapa);
  const porEtapa = Object.fromEntries(
    rows.map((r) => [r.etapa, r.total]),
  ) as Partial<Record<Etapa, number>>;
  const soma = (lista: readonly Etapa[]) =>
    lista.reduce((s, e) => s + (porEtapa[e] ?? 0), 0);
  return {
    andamento: soma(EM_ANDAMENTO),
    "no-ar": soma(NO_AR),
    pausados: porEtapa.pausado ?? 0,
    cancelados: porEtapa.cancelado ?? 0,
    todos: rows.reduce((s, r) => s + r.total, 0),
  };
}

// Os números do topo: em andamento, atrasados e mensalidades ativas por moeda
export async function resumoProjetos() {
  const hoje = hojeSP();
  const [andamento] = await db
    .select({
      total: count(),
      atrasados: sql<number>`count(*) filter (where ${projetos.prazo} < ${hoje})::int`,
    })
    .from(projetos)
    .where(inArray(projetos.etapa, [...EM_ANDAMENTO]));

  const mensalidades = await db
    .select({
      moeda: projetos.moeda,
      soma: sql<number>`coalesce(sum(${projetos.mensalidadeCentavos}), 0)::int`,
      total: count(),
    })
    .from(projetos)
    .where(eq(projetos.etapa, "manutencao"))
    .groupBy(projetos.moeda);

  return {
    emAndamento: andamento?.total ?? 0,
    atrasados: andamento?.atrasados ?? 0,
    mensalidades,
  };
}

export async function buscarProjeto(id: string) {
  const [linha] = await db
    .select({ projeto: projetos, cliente: clientes })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(eq(projetos.id, id))
    .limit(1);
  if (!linha) return null;

  const [eventos, tarefas, sprints] = await Promise.all([
    db
      .select()
      .from(projetoEventos)
      .where(eq(projetoEventos.projetoId, id))
      .orderBy(desc(projetoEventos.criadoEm)),
    db
      .select()
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, id))
      .orderBy(asc(projetoTarefas.ordem), asc(projetoTarefas.criadoEm)),
    db
      .select()
      .from(projetoSprints)
      .where(eq(projetoSprints.projetoId, id))
      .orderBy(asc(projetoSprints.ordem), asc(projetoSprints.criadoEm)),
  ]);
  return { ...linha, eventos, tarefas, sprints };
}

export async function listarClientes(busca?: string) {
  const termo = busca?.trim();
  return db
    .select({
      cliente: clientes,
      projetos: sql<number>`(select count(*)::int from projetos p where p.cliente_id = "clientes"."id")`,
      emManutencao: sql<boolean>`exists (select 1 from projetos p where p.cliente_id = "clientes"."id" and p.etapa = 'manutencao')`,
      ativos: sql<number>`(select count(*)::int from projetos p where p.cliente_id = "clientes"."id" and p.etapa in ('proposta','briefing','design','desenvolvimento','revisao'))`,
    })
    .from(clientes)
    .where(
      termo
        ? or(
            ilike(clientes.nome, `%${termo}%`),
            ilike(clientes.empresa, `%${termo}%`),
            ilike(clientes.email, `%${termo}%`),
            ilike(clientes.cidade, `%${termo}%`),
          )
        : undefined,
    )
    .orderBy(asc(clientes.nome))
    .limit(300);
}

export async function buscarCliente(id: string) {
  const [cliente] = await db
    .select()
    .from(clientes)
    .where(eq(clientes.id, id))
    .limit(1);
  if (!cliente) return null;
  const [lista, origem] = await Promise.all([
    db
      .select({ projeto: projetos, tarefasTotal, tarefasFeitas })
      .from(projetos)
      .where(eq(projetos.clienteId, id))
      .orderBy(desc(projetos.criadoEm)),
    cliente.contatoId
      ? db
          .select({
            id: contatos.id,
            nome: contatos.nome,
            origem: contatos.origem,
          })
          .from(contatos)
          .where(eq(contatos.id, cliente.contatoId))
          .limit(1)
      : Promise.resolve([]),
  ]);
  return { cliente, projetos: lista, contatoOrigem: origem[0] ?? null };
}

export async function clienteDoContato(contatoId: string) {
  const [c] = await db
    .select({ id: clientes.id, nome: clientes.nome })
    .from(clientes)
    .where(eq(clientes.contatoId, contatoId))
    .limit(1);
  return c ?? null;
}

export async function listarClientesParaSelecao() {
  return db
    .select({ id: clientes.id, nome: clientes.nome, empresa: clientes.empresa })
    .from(clientes)
    .orderBy(asc(clientes.nome));
}

export async function listarModelos() {
  return db.select().from(modelosProjeto);
}

export async function cronogramaDoModelo(tipo: TipoProjeto) {
  const [m] = await db
    .select({ cronograma: modelosProjeto.cronograma })
    .from(modelosProjeto)
    .where(eq(modelosProjeto.tipo, tipo));
  return m?.cronograma ?? null;
}

// Página pública do cliente: só o que ele pode ver (sem valores, notas ou cronograma interno)
export async function buscarAcompanhamento(token: string) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
  const [linha] = await db
    .select({
      id: projetos.id,
      nome: projetos.nome,
      etapa: projetos.etapa,
      ultimaEtapaAtiva: projetos.ultimaEtapaAtiva,
      moeda: projetos.moeda,
      prazo: projetos.prazo,
      entregueEm: projetos.entregueEm,
      urlProducao: projetos.urlProducao,
      urlPrevia: projetos.urlPrevia,
      atualizadoEm: projetos.atualizadoEm,
      cliente: clientes.nome,
      empresa: clientes.empresa,
    })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(eq(projetos.tokenAcompanhamento, token))
    .limit(1);
  if (!linha) return null;

  const [tarefas, eventos] = await Promise.all([
    db
      .select({
        titulo: projetoTarefas.titulo,
        feita: projetoTarefas.feita,
        status: projetoTarefas.status,
      })
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, linha.id))
      .orderBy(asc(projetoTarefas.ordem), asc(projetoTarefas.criadoEm)),
    // Só eventos de etapa: servem para marcar o que foi feito e o que foi pulado
    db
      .select({ texto: projetoEventos.texto })
      .from(projetoEventos)
      .where(
        and(
          eq(projetoEventos.projetoId, linha.id),
          eq(projetoEventos.tipo, "etapa"),
        ),
      ),
  ]);
  const { id: _id, ...publico } = linha;
  return { ...publico, tarefas, textosDeEtapa: eventos.map((e) => e.texto) };
}
