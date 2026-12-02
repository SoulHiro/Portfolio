"use client";

import { Check } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mudarEtapa } from "@/modules/projetos/actions/projeto-actions";
import { ETAPA_LABEL, type Etapa, TRILHO } from "@/modules/projetos/constantes";

export function TrilhoEtapas({
  projetoId,
  etapa,
}: {
  projetoId: string;
  etapa: Etapa;
}) {
  const [pendente, startTransition] = useTransition();
  // Mostra a etapa nova na hora; se a action falhar, volta sozinha
  const [atual, setAtual] = useOptimistic(etapa);
  const indiceAtual = TRILHO.indexOf(atual as (typeof TRILHO)[number]);
  const foraDoTrilho = indiceAtual === -1;

  function mudar(nova: Etapa) {
    if (nova === atual) return;
    startTransition(async () => {
      setAtual(nova);
      const r = await mudarEtapa(projetoId, nova);
      if (!r.ok) toast.error(r.error);
      else toast.success(`Etapa: ${ETAPA_LABEL[nova]}`);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ol
        aria-label="Etapas do projeto"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {TRILHO.map((e, i) => {
          const feita = !foraDoTrilho && i < indiceAtual;
          const ativa = e === atual;
          return (
            <li key={e}>
              <button
                type="button"
                onClick={() => mudar(e)}
                disabled={pendente}
                aria-current={ativa ? "step" : undefined}
                className={cn(
                  "press flex min-h-11 w-full items-center gap-2 rounded-sm border px-3 text-left text-label-sm transition-colors disabled:cursor-wait",
                  ativa && "border-foreground bg-foreground text-background",
                  feita && "border-border/60 text-foreground",
                  !ativa &&
                    !feita &&
                    "border-border/60 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                )}
              >
                <span className="font-mono text-label-xs opacity-70">
                  {feita ? (
                    <Check className="size-3" aria-label="concluída" />
                  ) : (
                    `0${i + 1}`
                  )}
                </span>
                {ETAPA_LABEL[e]}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3 text-body-sm">
        {foraDoTrilho ? (
          <span className="text-muted-foreground">
            Projeto{" "}
            <strong className="text-foreground">
              {ETAPA_LABEL[atual].toLowerCase()}
            </strong>
            . Escolha uma etapa acima para retomar.
          </span>
        ) : null}
        {atual !== "pausado" ? (
          <button
            type="button"
            onClick={() => mudar("pausado")}
            disabled={pendente}
            className="min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
          >
            Pausar
          </button>
        ) : null}
        {atual !== "cancelado" ? (
          <button
            type="button"
            onClick={() => mudar("cancelado")}
            disabled={pendente}
            className="min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive"
          >
            Cancelar projeto
          </button>
        ) : null}
      </div>
    </div>
  );
}
