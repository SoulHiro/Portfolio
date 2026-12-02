CREATE TYPE "public"."etapa_projeto" AS ENUM('proposta', 'briefing', 'design', 'desenvolvimento', 'revisao', 'publicado', 'manutencao', 'pausado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."moeda" AS ENUM('BRL', 'USD');--> statement-breakpoint
CREATE TYPE "public"."tipo_projeto" AS ENUM('site', 'loja', 'sistema', 'automacao', 'outro');--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"empresa" text,
	"email" text,
	"whatsapp" text,
	"cidade" text,
	"observacoes" text,
	"contato_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clientes_contato_id_unique" UNIQUE("contato_id")
);
--> statement-breakpoint
CREATE TABLE "projeto_eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projeto_id" uuid NOT NULL,
	"tipo" text DEFAULT 'nota' NOT NULL,
	"texto" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projeto_tarefas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projeto_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"feita" boolean DEFAULT false NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"concluida_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "projetos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cliente_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"tipo" "tipo_projeto" DEFAULT 'site' NOT NULL,
	"etapa" "etapa_projeto" DEFAULT 'proposta' NOT NULL,
	"valor_centavos" integer,
	"mensalidade_centavos" integer,
	"moeda" "moeda" DEFAULT 'BRL' NOT NULL,
	"prazo" date,
	"iniciado_em" date,
	"entregue_em" date,
	"escopo" text,
	"url_producao" text,
	"url_previa" text,
	"url_repositorio" text,
	"url_notion" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_contato_id_contatos_id_fk" FOREIGN KEY ("contato_id") REFERENCES "public"."contatos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projeto_eventos" ADD CONSTRAINT "projeto_eventos_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD CONSTRAINT "projeto_tarefas_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clientes_nome_idx" ON "clientes" USING btree ("nome");--> statement-breakpoint
CREATE INDEX "projeto_eventos_projeto_idx" ON "projeto_eventos" USING btree ("projeto_id");--> statement-breakpoint
CREATE INDEX "projeto_tarefas_projeto_idx" ON "projeto_tarefas" USING btree ("projeto_id");--> statement-breakpoint
CREATE INDEX "projetos_cliente_idx" ON "projetos" USING btree ("cliente_id");--> statement-breakpoint
CREATE INDEX "projetos_etapa_idx" ON "projetos" USING btree ("etapa");