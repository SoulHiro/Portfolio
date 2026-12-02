CREATE TABLE "modelos_projeto" (
	"tipo" "tipo_projeto" PRIMARY KEY NOT NULL,
	"checklist" text[] NOT NULL,
	"cronograma" jsonb NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
