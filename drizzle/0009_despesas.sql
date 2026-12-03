CREATE TYPE "public"."categoria_despesa" AS ENUM('ferramentas', 'hospedagem', 'impostos', 'contador', 'equipamento', 'cursos', 'marketing', 'taxas', 'outros');--> statement-breakpoint
CREATE TYPE "public"."frequencia_despesa" AS ENUM('mensal', 'anual');--> statement-breakpoint
CREATE TABLE "despesa_recorrencias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"descricao" text NOT NULL,
	"categoria" "categoria_despesa" NOT NULL,
	"valor_centavos" integer NOT NULL,
	"moeda" "moeda" DEFAULT 'BRL' NOT NULL,
	"frequencia" "frequencia_despesa" DEFAULT 'mensal' NOT NULL,
	"dia" integer NOT NULL,
	"mes" integer,
	"inicio" date NOT NULL,
	"fim" date,
	"pausada" boolean DEFAULT false NOT NULL,
	"projeto_id" uuid,
	"observacao" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "despesa_recorrencias_valor_positivo" CHECK ("despesa_recorrencias"."valor_centavos" > 0),
	CONSTRAINT "despesa_recorrencias_dia" CHECK ("despesa_recorrencias"."dia" between 1 and 31),
	CONSTRAINT "despesa_recorrencias_mes" CHECK ("despesa_recorrencias"."mes" is null or "despesa_recorrencias"."mes" between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "despesas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"descricao" text NOT NULL,
	"categoria" "categoria_despesa" NOT NULL,
	"valor_centavos" integer NOT NULL,
	"moeda" "moeda" DEFAULT 'BRL' NOT NULL,
	"valor_brl_centavos" integer,
	"vencimento" date,
	"pago_em" date,
	"forma_pagamento" "forma_pagamento",
	"competencia" text,
	"projeto_id" uuid,
	"recorrencia_id" uuid,
	"comprovante_url" text,
	"observacao" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "despesas_valor_positivo" CHECK ("despesas"."valor_centavos" > 0)
);
--> statement-breakpoint
ALTER TABLE "cobrancas" ADD COLUMN "valor_recebido_brl_centavos" integer;--> statement-breakpoint
ALTER TABLE "config_financeiro" ADD COLUMN "aliquota_imposto" integer;--> statement-breakpoint
ALTER TABLE "despesa_recorrencias" ADD CONSTRAINT "despesa_recorrencias_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "despesas" ADD CONSTRAINT "despesas_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "despesas" ADD CONSTRAINT "despesas_recorrencia_id_despesa_recorrencias_id_fk" FOREIGN KEY ("recorrencia_id") REFERENCES "public"."despesa_recorrencias"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "despesas_pago_em_idx" ON "despesas" USING btree ("pago_em");--> statement-breakpoint
CREATE INDEX "despesas_vencimento_idx" ON "despesas" USING btree ("vencimento");--> statement-breakpoint
CREATE INDEX "despesas_projeto_idx" ON "despesas" USING btree ("projeto_id");--> statement-breakpoint
CREATE UNIQUE INDEX "despesas_recorrencia_unica" ON "despesas" USING btree ("recorrencia_id","competencia") WHERE "despesas"."recorrencia_id" is not null;--> statement-breakpoint
-- Alíquota inicial do Simples (Anexo III, 1ª faixa): editável nas configurações do Financeiro
UPDATE "config_financeiro" SET "aliquota_imposto" = 600 WHERE "id" = 1 AND "aliquota_imposto" IS NULL;
