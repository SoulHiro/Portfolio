import {
  type AnyPgColumn,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { clientes, projetos } from "./projetos";

export const STATUS_CONTRATO = [
  "rascunho",
  "enviado",
  "assinado",
  "cancelado",
] as const;
export type StatusContrato = (typeof STATUS_CONTRATO)[number];

export const statusContratoEnum = pgEnum("status_contrato", STATUS_CONTRATO);
export const tipoContratoEnum = pgEnum("tipo_contrato", [
  "contrato",
  "aditivo",
]);

// Número do contrato: sequência do banco, nunca repete
export const contratoNumeroSeq = pgSequence("contrato_numero_seq", {
  startWith: 1,
});

// Tudo o que foi registrado no aceite: quanto mais, melhor a prova
export interface RegistroAceite {
  nome: string;
  email: string;
  documento: string | null;
  ip: string | null;
  userAgent: string | null;
  idioma: string | null;
  fusoNavegador: string | null;
  horaNavegador: string | null;
  telaNavegador: string | null;
  cidadeIp: string | null;
  regiaoIp: string | null;
  paisIp: string | null;
  consentimento: string;
  codigoEnviadoEm: string;
  codigoMensagemId: string | null;
  codigoConfirmadoEm: string;
  tentativasErradas: number;
  modeloVersao: string;
  url: string;
}

// Quem enviou pelo lado da CONTRATADA
export interface RegistroEnvio {
  adminEmail: string;
  ip: string | null;
  userAgent: string | null;
  enviadoEm: string;
}

// Contrato ou aditivo. Depois de assinado, um gatilho no banco impede qualquer mudança
// (só projeto_id e cliente_id podem virar nulos, se o projeto ou o cliente forem apagados).
export const contratos = pgTable(
  "contratos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    numero: integer("numero").notNull().unique(),
    tipo: tipoContratoEnum("tipo").notNull().default("contrato"),
    contratoPaiId: uuid("contrato_pai_id").references(
      (): AnyPgColumn => contratos.id,
      { onDelete: "restrict" },
    ),
    // Projeto e cliente podem sumir; o contrato assinado continua, com tudo dentro dele
    projetoId: uuid("projeto_id").references(() => projetos.id, {
      onDelete: "set null",
    }),
    clienteId: uuid("cliente_id").references(() => clientes.id, {
      onDelete: "set null",
    }),
    status: statusContratoEnum("status").notNull().default("rascunho"),
    modeloVersao: text("modelo_versao").notNull(),
    // Texto com campos {{...}}; os valores ficam em "dados"
    texto: text("texto").notNull(),
    dados: jsonb("dados").$type<Record<string, string>>().notNull(),
    // Link do cliente (página de leitura e aceite)
    token: text("token").notNull().unique(),
    // Código de confirmação por e-mail (só o hash é guardado)
    codigoHash: text("codigo_hash"),
    codigoExpiraEm: timestamp("codigo_expira_em", { withTimezone: true }),
    codigoEnviadoEm: timestamp("codigo_enviado_em", { withTimezone: true }),
    codigoMensagemId: text("codigo_mensagem_id"),
    codigoTentativas: integer("codigo_tentativas").notNull().default(0),
    envio: jsonb("envio").$type<RegistroEnvio>(),
    enviadoEm: timestamp("enviado_em", { withTimezone: true }),
    // Congelados na assinatura
    assinadoEm: timestamp("assinado_em", { withTimezone: true }),
    textoAssinado: text("texto_assinado"),
    hashTexto: text("hash_texto"),
    aceite: jsonb("aceite").$type<RegistroAceite>(),
    pdfBase64: text("pdf_base64"),
    hashPdf: text("hash_pdf"),
    canceladoEm: timestamp("cancelado_em", { withTimezone: true }),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("contratos_projeto_idx").on(t.projetoId),
    index("contratos_pai_idx").on(t.contratoPaiId),
  ],
);

// Trilha de auditoria: só cresce (gatilho no banco impede alterar)
export const contratoEventos = pgTable(
  "contrato_eventos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contratoId: uuid("contrato_id")
      .notNull()
      .references(() => contratos.id, { onDelete: "cascade" }),
    tipo: text("tipo").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    detalhe: jsonb("detalhe").$type<Record<string, unknown>>(),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("contrato_eventos_contrato_idx").on(t.contratoId)],
);

export type Contrato = typeof contratos.$inferSelect;
export type ContratoEvento = typeof contratoEventos.$inferSelect;
