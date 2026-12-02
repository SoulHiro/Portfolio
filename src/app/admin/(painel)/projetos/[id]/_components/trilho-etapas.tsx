"use client";

import { Check, Lock } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mudarEtapa } from "@/modules/projetos/actions/projeto-actions";
import {
  destinosPermitidos,
  ETAPA_LABEL,
  ETAPAS_OPCIONAIS,
  type Etapa,
  TRILHO,
} from "@/modules/projetos/constantes";

interface Props {
  projetoId: string;
  etapa: Etapa;
  ultimaEtapaAtiva: Etapa | null;
  // Etapas do trilho por onde o projeto já passou (vem da linha do tempo)
  visitadas: Etapa[];
}

export function TrilhoEtapas({
  projetoId,
  etapa,
  ultimaEtapaAtiva,
  visitadas,
}: Props) {
  const [pendente, startTransition] = useTransition();
  // Mostra a etapa nova na hora; se a action falhar, volta sozinha
  const [atual, setAtual] = useOptimistic(etapa);

  const permitidos = destinosPermitidos(atual, ultimaEtapaAtiva);
  const referencia = TRILHO.includes(atual as (typeof TRILHO)[number])
    ? atual
    : (ultimaEtapaAtiva ?? "proposta");
  const indiceRef = TRILHO.indexOf(referencia as (typeof TRILHO)[number]);
  const foraDoTrilho = atual === "pausado" || atual === "cancelado";

  function mudar(nova: Etapa) {
    if (nova === atual || !permitidos.has(nova)) return;
    startTransition(async () => {
      setAtual(nova);
      const r = await mudarEtapa(projetoId, nova);
      if (!r.ok) toast.error(r.error);
      else toast.success(`Etapa: ${ETAPA_LABEL[nova]}`);
    });
  }

  // Por que uma etapa à frente está bloqueada: a primeira obrigatória no caminho
  function motivoBloqueio(i: number): string {
    for (let j = indiceRef + 1; j < i; j++) {
      if (!ETAPAS_OPCIONAIS.includes(TRILHO[j])) {
        return `Passe antes por ${ETAPA_LABEL[TRILHO[j]]}`;
      }
    }
    return foraDoTrilho ? `Retome o projeto antes` : "Indisponível";
  }

  return (
    <div className="flex flex-col gap-4">
      <ol
        aria-label="Etapas do projeto"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {TRILHO.map((e, i) => {
          const ativa = e === atual;
          const antes = i < indiceRef;
          const pulada = antes && !visitadas.includes(e);
          const feita = antes && !pulada;
          const liberada = permitidos.has(e);
          const motivo = !liberada && !ativa ? motivoBloqueio(i) : undefined;
          const opcional = ETAPAS_OPCIONAIS.includes(e);

          return (
            <li key={e}>
              <button
                type="button"
                onClick={() => mudar(e)}
                disabled={pendente || !liberada || ativa}
                aria-current={ativa ? "step" : undefined}
                title={
                  motivo ??
                  (antes && liberada
                    ? `Voltar para ${ETAPA_LABEL[e]}`
                    : undefined)
                }
                className={cn(
                  // Número em cima e nome embaixo: "Desenvolvimento" cabe na coluna
                  "press flex min-h-14 w-full min-w-0 flex-col items-start justify-center gap-0.5 rounded-sm border px-3 py-2 text-left transition-colors",
                  ativa &&
                    "border-foreground bg-foreground text-background disabled:cursor-default",
                  feita &&
                    "border-border/60 text-foreground hover:border-foreground/40",
                  pulada &&
                    "border-dashed border-border/60 text-muted-foreground/70 hover:border-foreground/40",
                  !ativa &&
                    !antes &&
                    liberada &&
                    "border-border/60 text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                  !ativa &&
                    !liberada &&
                    "cursor-not-allowed border-border/30 text-muted-foreground/40",
                )}
              >
                <span className="flex items-center gap-1.5 font-mono text-label-xs opacity-80">
                  {feita ? (
                    <Check className="size-3" aria-hidden="true" />
                  ) : null}
                  {!ativa && !liberada ? (
                    <Lock className="size-3" aria-hidden="true" />
                  ) : null}
                  {`0${i + 1}`}
                  {pulada ? " · pulada" : feita ? " · feita" : ""}
                  {!ativa && !antes && opcional && liberada
                    ? " · opcional"
                    : ""}
                </span>
                <span className="w-full truncate text-label-sm">
                  {ETAPA_LABEL[e]}
                </span>
                {motivo ? <span className="sr-only">{motivo}</span> : null}
              </button>
            </li>
          );
        })}
      </ol>

      {foraDoTrilho ? (
        <p className="text-body-sm text-muted-foreground">
          Projeto{" "}
          <strong className="text-foreground">
            {ETAPA_LABEL[atual].toLowerCase()}
          </strong>
          . Retome em {ETAPA_LABEL[referencia]} ou numa etapa anterior.
        </p>
      ) : null}
    </div>
  );
}
