ALTER TABLE "projetos" ADD COLUMN "token_acompanhamento" text;--> statement-breakpoint
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_token_acompanhamento_unique" UNIQUE("token_acompanhamento");