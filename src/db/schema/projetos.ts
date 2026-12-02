import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  type Cronograma,
  ETAPAS,
  MOEDAS,
  STATUS_TAREFA,
  TIPOS_PROJETO,
} from "@/modules/projetos/constantes";
import { contatos } from "./contatos";

export { ETAPAS, MOEDAS, TIPOS_PROJETO };
export type { Etapa, Moeda, TipoProjeto } from "@/modules/projetos/constantes";

export const etapaEnum = pgEnum("etapa_projeto", ETAPAS);
export const tipoProjetoEnum = pgEnum("tipo_projeto", TIPOS_PROJETO);
export const moedaEnum = pgEnum("moeda", MOEDAS);
export const statusTarefaEnum = pgEnum("status_tarefa", STATUS_TAREFA);

const criadoEm = () =>
  timestamp("criado_em", { withTimezone: true }).notNull().defaultNow();
const atualizadoEm = () =>
  timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow();

// Quem paga. Documento e endereço só entram na fase de contratos.
export const clientes = pgTable(
  "clientes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nome: text("nome").notNull(),
    empresa: text("empresa"),
    email: text("email"),
    whatsapp: text("whatsapp"),
    cidade: text("cidade"),
    // Dados do contrato (fase 5). Só entram quando há contrato: guardar antes é risco de LGPD sem uso.
    tipoPessoa: text("tipo_pessoa", { enum: ["pf", "pj"] })
      .notNull()
      .default("pf"),
    documento: text("documento"),
    razaoSocial: text("razao_social"),
    representante: text("representante"),
    representanteCpf: text("representante_cpf"),
    endereco: text("endereco"),
    // Empresa que precisa de NFS-e: o aviso diário lembra de emitir depois de cada pagamento
    precisaNota: boolean("precisa_nota").notNull().default(false),
    observacoes: text("observacoes"),
    // Contato de origem; se o contato for apagado, o cliente continua
    contatoId: uuid("contato_id")
      .unique()
      .references(() => contatos.id, { onDelete: "set null" }),
    criadoEm: criadoEm(),
    atualizadoEm: atualizadoEm(),
  },
  (t) => [index("clientes_nome_idx").on(t.nome)],
);

export const projetos = pgTable(
  "projetos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clienteId: uuid("cliente_id")
      .notNull()
      .references(() => clientes.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    tipo: tipoProjetoEnum("tipo").notNull().default("site"),
    etapa: etapaEnum("etapa").notNull().default("proposta"),
    // Etapa em que estava antes de pausar/cancelar: é de onde o projeto retoma
    ultimaEtapaAtiva: etapaEnum("ultima_etapa_ativa"),
    // Dias ideais por etapa definidos neste projeto (vazio = padrão do tipo)
    cronogramaDias: jsonb("cronograma_dias").$type<Cronograma>(),
    // Link só de leitura para o cliente (null = desativado). Trocar o token invalida o link antigo.
    tokenAcompanhamento: text("token_acompanhamento").unique(),
    // Dinheiro sempre em centavos: soma e compara sem erro de arredondamento
    valorCentavos: integer("valor_centavos"),
    mensalidadeCentavos: integer("mensalidade_centavos"),
    // Dia do mês em que a mensalidade vence (1 a 31; meses curtos usam o último dia)
    diaVencimento: integer("dia_vencimento"),
    // Revisão (contrato 2.5 a 2.7): rodadas pedidas, quem está devendo resposta e desde quando
    revisaoRodadas: integer("revisao_rodadas").notNull().default(0),
    revisaoAguardando: text("revisao_aguardando", {
      enum: ["cliente", "ajustes"],
    }),
    revisaoDesde: date("revisao_desde", { mode: "string" }),
    aprovadoEm: date("aprovado_em", { mode: "string" }),
    moeda: moedaEnum("moeda").notNull().default("BRL"),
    prazo: date("prazo", { mode: "string" }),
    iniciadoEm: date("iniciado_em", { mode: "string" }),
    entregueEm: date("entregue_em", { mode: "string" }),
    escopo: text("escopo"),
    urlProducao: text("url_producao"),
    urlPrevia: text("url_previa"),
    urlRepositorio: text("url_repositorio"),
    urlNotion: text("url_notion"),
    criadoEm: criadoEm(),
    atualizadoEm: atualizadoEm(),
  },
  (t) => [
    index("projetos_cliente_idx").on(t.clienteId),
    index("projetos_etapa_idx").on(t.etapa),
  ],
);

// Linha do tempo do projeto: notas suas e mudanças de etapa
export const projetoEventos = pgTable(
  "projeto_eventos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projetoId: uuid("projeto_id")
      .notNull()
      .references(() => projetos.id, { onDelete: "cascade" }),
    tipo: text("tipo", { enum: ["nota", "etapa"] })
      .notNull()
      .default("nota"),
    texto: text("texto").notNull(),
    criadoEm: criadoEm(),
  },
  (t) => [index("projeto_eventos_projeto_idx").on(t.projetoId)],
);

// Sprints: blocos de trabalho com começo e fim (ex.: uma semana)
export const projetoSprints = pgTable(
  "projeto_sprints",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projetoId: uuid("projeto_id")
      .notNull()
      .references(() => projetos.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    objetivo: text("objetivo"),
    inicio: date("inicio", { mode: "string" }),
    fim: date("fim", { mode: "string" }),
    ordem: integer("ordem").notNull().default(0),
    criadoEm: criadoEm(),
  },
  (t) => [index("projeto_sprints_projeto_idx").on(t.projetoId)],
);

// Tarefas do projeto (antiga checklist): status do quadro, sprint e datas
export const projetoTarefas = pgTable(
  "projeto_tarefas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projetoId: uuid("projeto_id")
      .notNull()
      .references(() => projetos.id, { onDelete: "cascade" }),
    titulo: text("titulo").notNull(),
    // "feita" acompanha o status (feito = true); fica para as contagens e o link do cliente
    feita: boolean("feita").notNull().default(false),
    status: statusTarefaEnum("status").notNull().default("a_fazer"),
    sprintId: uuid("sprint_id").references(() => projetoSprints.id, {
      onDelete: "set null",
    }),
    inicio: date("inicio", { mode: "string" }),
    fim: date("fim", { mode: "string" }),
    ordem: integer("ordem").notNull().default(0),
    criadoEm: criadoEm(),
    concluidaEm: timestamp("concluida_em", { withTimezone: true }),
  },
  (t) => [index("projeto_tarefas_projeto_idx").on(t.projetoId)],
);

export type Cliente = typeof clientes.$inferSelect;
export type Projeto = typeof projetos.$inferSelect;
export type ProjetoEvento = typeof projetoEventos.$inferSelect;
export type ProjetoTarefa = typeof projetoTarefas.$inferSelect;
export type ProjetoSprint = typeof projetoSprints.$inferSelect;

// Modelo de cada tipo de projeto: a checklist e os dias ideais com que um projeto novo nasce.
// Sem linha para o tipo = usa o padrão do código (CHECKLIST_PADRAO / CRONOGRAMA_PADRAO).
export const modelosProjeto = pgTable("modelos_projeto", {
  tipo: tipoProjetoEnum("tipo").primaryKey(),
  checklist: text("checklist").array().notNull(),
  cronograma: jsonb("cronograma").$type<Cronograma>().notNull(),
  atualizadoEm: atualizadoEm(),
});

export type ModeloProjeto = typeof modelosProjeto.$inferSelect;
