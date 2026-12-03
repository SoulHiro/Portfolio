import { sql } from "drizzle-orm";
import {
  boolean,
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
import {
  CATEGORIAS_DESPESA,
  FREQUENCIAS,
} from "@/modules/financeiro/despesas-regras";
import { FORMAS_PAGAMENTO, TIPOS_COBRANCA } from "@/modules/financeiro/regras";
import { moedaEnum, projetos } from "./projetos";

export const tipoCobrancaEnum = pgEnum("tipo_cobranca", TIPOS_COBRANCA);
export const formaPagamentoEnum = pgEnum("forma_pagamento", FORMAS_PAGAMENTO);
export const categoriaDespesaEnum = pgEnum(
  "categoria_despesa",
  CATEGORIAS_DESPESA,
);
export const frequenciaEnum = pgEnum("frequencia_despesa", FREQUENCIAS);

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
    // Recebido em dólar: quanto entrou na conta em reais (vai para o líquido do mês)
    valorRecebidoBrlCentavos: integer("valor_recebido_brl_centavos"),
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
    // Imposto estimado sobre o recebido, em centésimos de % (600 = 6,00%). Vazio = não estimar.
    aliquotaImposto: integer("aliquota_imposto"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("config_financeiro_uma_linha", sql`${t.id} = 1`)],
);

// Despesa que se repete (assinatura, contador, domínio): lança sozinha "a pagar" 7 dias antes
export const despesaRecorrencias = pgTable(
  "despesa_recorrencias",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    descricao: text("descricao").notNull(),
    categoria: categoriaDespesaEnum("categoria").notNull(),
    valorCentavos: integer("valor_centavos").notNull(),
    moeda: moedaEnum("moeda").notNull().default("BRL"),
    frequencia: frequenciaEnum("frequencia").notNull().default("mensal"),
    dia: integer("dia").notNull(),
    // Só nas anuais: mês do ano (1 a 12)
    mes: integer("mes"),
    inicio: date("inicio", { mode: "string" }).notNull(),
    fim: date("fim", { mode: "string" }),
    pausada: boolean("pausada").notNull().default(false),
    projetoId: uuid("projeto_id").references(() => projetos.id, {
      onDelete: "set null",
    }),
    observacao: text("observacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("despesa_recorrencias_valor_positivo", sql`${t.valorCentavos} > 0`),
    check("despesa_recorrencias_dia", sql`${t.dia} between 1 and 31`),
    check(
      "despesa_recorrencias_mes",
      sql`${t.mes} is null or ${t.mes} between 1 and 12`,
    ),
  ],
);

// Tudo o que sai: pago ou a pagar. Conta no mês em que foi pago (regime de caixa).
export const despesas = pgTable(
  "despesas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    descricao: text("descricao").notNull(),
    categoria: categoriaDespesaEnum("categoria").notNull(),
    valorCentavos: integer("valor_centavos").notNull(),
    moeda: moedaEnum("moeda").notNull().default("BRL"),
    // Em dólar: quanto saiu da conta em reais (com IOF)
    valorBrlCentavos: integer("valor_brl_centavos"),
    vencimento: date("vencimento", { mode: "string" }),
    pagoEm: date("pago_em", { mode: "string" }),
    formaPagamento: formaPagamentoEnum("forma_pagamento"),
    // "AAAA-MM": mês da recorrência ou, no DAS, o mês de faturamento a que ele se refere
    competencia: text("competencia"),
    projetoId: uuid("projeto_id").references(() => projetos.id, {
      onDelete: "set null",
    }),
    recorrenciaId: uuid("recorrencia_id").references(
      () => despesaRecorrencias.id,
      { onDelete: "set null" },
    ),
    comprovanteUrl: text("comprovante_url"),
    observacao: text("observacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("despesas_pago_em_idx").on(t.pagoEm),
    index("despesas_vencimento_idx").on(t.vencimento),
    index("despesas_projeto_idx").on(t.projetoId),
    uniqueIndex("despesas_recorrencia_unica")
      .on(t.recorrenciaId, t.competencia)
      .where(sql`${t.recorrenciaId} is not null`),
    check("despesas_valor_positivo", sql`${t.valorCentavos} > 0`),
  ],
);

export type Cobranca = typeof cobrancas.$inferSelect;
export type Despesa = typeof despesas.$inferSelect;
export type DespesaRecorrencia = typeof despesaRecorrencias.$inferSelect;
export type ConfigFinanceiro = typeof configFinanceiro.$inferSelect;
