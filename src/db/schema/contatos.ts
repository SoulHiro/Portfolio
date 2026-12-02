import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { ORIGENS, STATUS } from "@/modules/contatos/constantes";

export { ORIGENS, STATUS };
export type { Origem, Status } from "@/modules/contatos/constantes";

export const origemEnum = pgEnum("origem_contato", ORIGENS);
export const statusEnum = pgEnum("status_contato", STATUS);

export const contatos = pgTable(
  "contatos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nome: text("nome").notNull(),
    email: text("email"),
    whatsapp: text("whatsapp"),
    empresa: text("empresa"),
    origem: origemEnum("origem").notNull(),
    status: statusEnum("status").notNull().default("novo"),
    etiquetas: text("etiquetas").array().notNull().default([]),
    // O texto que a pessoa escreveu (pedido, mensagem ou anotação da prospecção)
    mensagem: text("mensagem"),
    // Campos que variam por origem: tipos de projeto, orçamento, prazo, idioma, assunto...
    detalhes: jsonb("detalhes")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("contatos_status_idx").on(t.status),
    index("contatos_criado_idx").on(t.criadoEm),
  ],
);

// Linha do tempo de cada contato: notas suas e mudanças de status
export const notas = pgTable(
  "notas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contatoId: uuid("contato_id")
      .notNull()
      .references(() => contatos.id, { onDelete: "cascade" }),
    tipo: text("tipo", { enum: ["nota", "status"] })
      .notNull()
      .default("nota"),
    texto: text("texto").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("notas_contato_idx").on(t.contatoId)],
);

export type Contato = typeof contatos.$inferSelect;
export type NovoContato = typeof contatos.$inferInsert;
export type Nota = typeof notas.$inferSelect;
