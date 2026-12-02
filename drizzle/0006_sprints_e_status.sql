CREATE TYPE "public"."status_tarefa" AS ENUM('a_fazer', 'fazendo', 'esperando', 'feito');--> statement-breakpoint
CREATE TABLE "projeto_sprints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"projeto_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"objetivo" text,
	"inicio" date,
	"fim" date,
	"ordem" integer DEFAULT 0 NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD COLUMN "status" "status_tarefa" DEFAULT 'a_fazer' NOT NULL;--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD COLUMN "sprint_id" uuid;--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD COLUMN "inicio" date;--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD COLUMN "fim" date;--> statement-breakpoint
ALTER TABLE "projeto_sprints" ADD CONSTRAINT "projeto_sprints_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "projeto_sprints_projeto_idx" ON "projeto_sprints" USING btree ("projeto_id");--> statement-breakpoint
ALTER TABLE "projeto_tarefas" ADD CONSTRAINT "projeto_tarefas_sprint_id_projeto_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."projeto_sprints"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Tarefas que já estavam marcadas como feitas entram na coluna Feito
UPDATE "projeto_tarefas" SET "status" = 'feito' WHERE "feita" = true;
