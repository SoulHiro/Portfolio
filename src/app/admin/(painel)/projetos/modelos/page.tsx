import { MoveLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  CHECKLIST_PADRAO,
  CRONOGRAMA_PADRAO,
  TIPO_LABEL,
  TIPOS_PROJETO,
  type TipoProjeto,
} from "@/modules/projetos/constantes";
import { listarModelos } from "@/modules/projetos/queries";
import { linkVoltar } from "../../_components/campos";
import { EditorModelo } from "./_components/editor-modelo";

export const metadata = { title: "Modelos de projeto" };

type Props = { searchParams: Promise<{ tipo?: string }> };

export default async function ModelosPage({ searchParams }: Props) {
  const { tipo: t } = await searchParams;
  const tipo: TipoProjeto = TIPOS_PROJETO.includes(t as TipoProjeto)
    ? (t as TipoProjeto)
    : "site";
  const modelos = await listarModelos();
  const salvo = modelos.find((m) => m.tipo === tipo);

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <Link href="/admin/projetos" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Projetos
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-h2 tracking-tight">
          Modelos{" "}
          <span className="italic text-muted-foreground">de projeto.</span>
        </h1>
        <p className="text-body-sm text-muted-foreground text-pretty">
          A checklist e os dias ideais com que cada projeto novo nasce. Mudar
          aqui não altera projetos que já existem; nesses, ajuste direto na
          página do projeto.
        </p>
      </div>

      <nav aria-label="Tipo de projeto" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex min-w-max gap-1 border-b border-border/60">
          {TIPOS_PROJETO.map((x) => {
            const ativo = x === tipo;
            const personalizado = modelos.some((m) => m.tipo === x);
            return (
              <li key={x}>
                <Link
                  href={`/admin/projetos/modelos?tipo=${x}`}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-label-md transition-colors",
                    ativo
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {TIPO_LABEL[x]}
                  {personalizado ? (
                    <>
                      <span
                        className="size-1.5 rounded-full bg-foreground/60"
                        aria-hidden="true"
                      />
                      <span className="sr-only">(ajustado)</span>
                    </>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* A chave recria o editor ao trocar de tipo ou depois de salvar/restaurar */}
      <EditorModelo
        key={`${tipo}-${salvo?.atualizadoEm.toISOString() ?? "padrao"}`}
        tipo={tipo}
        checklist={salvo?.checklist ?? CHECKLIST_PADRAO[tipo]}
        cronograma={{
          ...CRONOGRAMA_PADRAO[tipo],
          ...(salvo?.cronograma ?? {}),
        }}
        personalizado={Boolean(salvo)}
      />
    </div>
  );
}
