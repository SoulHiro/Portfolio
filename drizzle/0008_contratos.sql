CREATE TYPE "public"."status_contrato" AS ENUM('rascunho', 'enviado', 'assinado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."tipo_contrato" AS ENUM('contrato', 'aditivo');--> statement-breakpoint
CREATE SEQUENCE "public"."contrato_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "contrato_eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contrato_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"ip" text,
	"user_agent" text,
	"detalhe" jsonb,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contratos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" integer NOT NULL,
	"tipo" "tipo_contrato" DEFAULT 'contrato' NOT NULL,
	"contrato_pai_id" uuid,
	"projeto_id" uuid,
	"cliente_id" uuid,
	"status" "status_contrato" DEFAULT 'rascunho' NOT NULL,
	"modelo_versao" text NOT NULL,
	"texto" text NOT NULL,
	"dados" jsonb NOT NULL,
	"token" text NOT NULL,
	"codigo_hash" text,
	"codigo_expira_em" timestamp with time zone,
	"codigo_enviado_em" timestamp with time zone,
	"codigo_mensagem_id" text,
	"codigo_tentativas" integer DEFAULT 0 NOT NULL,
	"envio" jsonb,
	"enviado_em" timestamp with time zone,
	"assinado_em" timestamp with time zone,
	"texto_assinado" text,
	"hash_texto" text,
	"aceite" jsonb,
	"pdf_base64" text,
	"hash_pdf" text,
	"cancelado_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contratos_numero_unique" UNIQUE("numero"),
	CONSTRAINT "contratos_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "tipo_pessoa" text DEFAULT 'pf' NOT NULL;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "documento" text;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "razao_social" text;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "representante" text;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "representante_cpf" text;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "endereco" text;--> statement-breakpoint
ALTER TABLE "projetos" ADD COLUMN "revisao_rodadas" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "projetos" ADD COLUMN "revisao_aguardando" text;--> statement-breakpoint
ALTER TABLE "projetos" ADD COLUMN "revisao_desde" date;--> statement-breakpoint
ALTER TABLE "projetos" ADD COLUMN "aprovado_em" date;--> statement-breakpoint
ALTER TABLE "config_financeiro" ADD COLUMN "emissor_endereco" text;--> statement-breakpoint
ALTER TABLE "config_financeiro" ADD COLUMN "emissor_representante" text;--> statement-breakpoint
ALTER TABLE "config_financeiro" ADD COLUMN "emissor_email" text;--> statement-breakpoint
ALTER TABLE "config_financeiro" ADD COLUMN "emissor_whatsapp" text;--> statement-breakpoint
ALTER TABLE "contrato_eventos" ADD CONSTRAINT "contrato_eventos_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_contrato_pai_id_contratos_id_fk" FOREIGN KEY ("contrato_pai_id") REFERENCES "public"."contratos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contrato_eventos_contrato_idx" ON "contrato_eventos" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "contratos_projeto_idx" ON "contratos" USING btree ("projeto_id");--> statement-breakpoint
CREATE INDEX "contratos_pai_idx" ON "contratos" USING btree ("contrato_pai_id");--> statement-breakpoint
-- Contrato assinado não muda: só projeto_id e cliente_id podem virar nulos (projeto ou cliente apagado)
CREATE OR REPLACE FUNCTION contrato_assinado_imutavel() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'assinado' THEN
      RAISE EXCEPTION 'Contrato assinado não pode ser apagado (%).', OLD.numero;
    END IF;
    RETURN OLD;
  END IF;
  IF OLD.status = 'assinado' AND
     (to_jsonb(NEW) - 'projeto_id' - 'cliente_id' - 'atualizado_em')
       IS DISTINCT FROM
     (to_jsonb(OLD) - 'projeto_id' - 'cliente_id' - 'atualizado_em') THEN
    RAISE EXCEPTION 'Contrato assinado não pode ser alterado (%).', OLD.numero;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER contratos_imutavel BEFORE UPDATE OR DELETE ON "contratos"
  FOR EACH ROW EXECUTE FUNCTION contrato_assinado_imutavel();
--> statement-breakpoint
-- A trilha de auditoria só cresce
CREATE OR REPLACE FUNCTION contrato_evento_somente_insercao() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Eventos de contrato não podem ser alterados.';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER contrato_eventos_imutavel BEFORE UPDATE ON "contrato_eventos"
  FOR EACH ROW EXECUTE FUNCTION contrato_evento_somente_insercao();
