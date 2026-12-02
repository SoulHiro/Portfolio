import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { FORMAS_PAGAMENTO, TIPOS_COBRANCA } from "@/modules/financeiro/regras";
import { moedaEnum, projetos } from "./projetos";

export const tipoCobrancaEnum = pgEnum("tipo_cobranca", TIPOS_COBRANCA);
export const formaPagamentoEnum = pgEnum("forma_pagamento", FORMAS_PAGAMENTO);

// Número do recibo: sequência do banco, nunca repete nem volta (mesmo se um pagamento for desfeito)
export const reciboNumeroSeq = pgSequence("recibo_numero_seq", {
  startWith: 1,
});

// Tudo o que o cliente deve ou pagou: entrada, entrega, parcelas, mensalidades e avulsas
export const cobrancas = pgTable(
  "cobrancas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projetoId: uuid("projeto_id")
      .notNull()
      .references(() => projetos.id, { onDelete: "cascade" }),
    tipo: tipoCobrancaEnum("tipo").notNull(),
    descricao: text("descricao").notNull(),
    // Mês de referência da mensalidade ("AAAA-MM"); evita gerar a mesma duas vezes
    competencia: text("competencia"),
    valorCentavos: integer("valor_centavos").notNull(),
    moeda: moedaEnum("moeda").notNull().default("BRL"),
    // Vazio = espera um evento (a entrega vence quando o projeto vai para o ar)
    vencimento: date("vencimento", { mode: "string" }),
    pagoEm: date("pago_em", { mode: "string" }),
    formaPagamento: formaPagamentoEnum("forma_pagamento"),
    observacao: text("observacao"),
    canceladaEm: timestamp("cancelada_em", { withTimezone: true }),
    // Recibo: número e link secreto nascem quando a cobrança é marcada como paga
    reciboNumero: integer("recibo_numero").unique(),
    tokenRecibo: text("token_recibo").unique(),
    nfseNumero: text("nfse_numero"),
    nfseUrl: text("nfse_url"),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("cobrancas_projeto_idx").on(t.projetoId),
    index("cobrancas_vencimento_idx").on(t.vencimento),
    uniqueIndex("cobrancas_mensalidade_unica")
      .on(t.projetoId, t.competencia)
      .where(sql`${t.competencia} is not null`),
    check("cobrancas_valor_positivo", sql`${t.valorCentavos} > 0`),
  ],
);

// Dados de quem cobra: vão nas mensagens e no recibo. Uma linha só (id = 1).
export const configFinanceiro = pgTable(
  "config_financeiro",
  {
    id: integer("id").primaryKey().default(1),
    emissorNome: text("emissor_nome").notNull().default("Victor M. Santos"),
    // CPF ou CNPJ: opcional, aparece no recibo se preenchido
    emissorDocumento: text("emissor_documento"),
    emissorCidade: text("emissor_cidade"),
    // Qualificação da CONTRATADA no contrato
    emissorEndereco: text("emissor_endereco"),
    emissorRepresentante: text("emissor_representante"),
    emissorEmail: text("emissor_email"),
    emissorWhatsapp: text("emissor_whatsapp"),
    chavePix: text("chave_pix"),
    percentualEntrada: integer("percentual_entrada").notNull().default(50),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("config_financeiro_uma_linha", sql`${t.id} = 1`)],
);

export type Cobranca = typeof cobrancas.$inferSelect;
export type ConfigFinanceiro = typeof configFinanceiro.$inferSelect;
