CREATE TYPE "public"."forma_pagamento" AS ENUM('pix', 'transferencia', 'dinheiro', 'cartao', 'boleto', 'outro');--> statement-breakpoint
CREATE TYPE "public"."tipo_cobranca" AS ENUM('entrada', 'entrega', 'parcela', 'mensalidade', 'avulsa');--> statement-breakpoint
CREATE SEQUENCE "public"."recibo_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "cobrancas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projeto_id" uuid NOT NULL,
	"tipo" "tipo_cobranca" NOT NULL,
	"descricao" text NOT NULL,
	"competencia" text,
	"valor_centavos" integer NOT NULL,
	"moeda" "moeda" DEFAULT 'BRL' NOT NULL,
	"vencimento" date,
	"pago_em" date,
	"forma_pagamento" "forma_pagamento",
	"observacao" text,
	"cancelada_em" timestamp with time zone,
	"recibo_numero" integer,
	"token_recibo" text,
	"nfse_numero" text,
	"nfse_url" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cobrancas_recibo_numero_unique" UNIQUE("recibo_numero"),
	CONSTRAINT "cobrancas_token_recibo_unique" UNIQUE("token_recibo"),
	CONSTRAINT "cobrancas_valor_positivo" CHECK ("cobrancas"."valor_centavos" > 0)
);
--> statement-breakpoint
CREATE TABLE "config_financeiro" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"emissor_nome" text DEFAULT 'Victor M. Santos' NOT NULL,
	"emissor_documento" text,
	"emissor_cidade" text,
	"chave_pix" text,
	"percentual_entrada" integer DEFAULT 50 NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "config_financeiro_uma_linha" CHECK ("config_financeiro"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "precisa_nota" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "projetos" ADD COLUMN "dia_vencimento" integer;--> statement-breakpoint
ALTER TABLE "cobrancas" ADD CONSTRAINT "cobrancas_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cobrancas_projeto_idx" ON "cobrancas" USING btree ("projeto_id");--> statement-breakpoint
CREATE INDEX "cobrancas_vencimento_idx" ON "cobrancas" USING btree ("vencimento");--> statement-breakpoint
CREATE UNIQUE INDEX "cobrancas_mensalidade_unica" ON "cobrancas" USING btree ("projeto_id","competencia") WHERE "cobrancas"."competencia" is not null;--> statement-breakpoint
INSERT INTO "config_financeiro" ("id") VALUES (1) ON CONFLICT DO NOTHING;
