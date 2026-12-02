"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { salvarCronograma } from "@/modules/projetos/actions/projeto-actions";
import { ETAPA_LABEL, type EtapaComTempo } from "@/modules/projetos/constantes";
import { botaoSecundario, titulosecao } from "../../../_components/campos";

export interface LinhaCronograma {
  etapa: EtapaComTempo;
  ideal: number;
  // Dias reais (null = ainda não chegou nesta etapa)
  real: number | null;
  atual: boolean;
  pulada: boolean;
}

interface Props {
  projetoId: string;
  linhas: LinhaCronograma[];
  personalizado: boolean;
  previsao: string | null; // "dd/mm/aaaa"
  prazo: string | null;
  estouraPrazo: boolean;
}

const fmt = (n: number) => (n < 1 ? "< 1" : String(Math.round(n)));

export function Cronograma({
  projetoId,
  linhas,
  personalizado,
  previsao,
  prazo,
  estouraPrazo,
}: Props) {
  const [editando, setEditando] = useState(false);
  const [pendente, startTransition] = useTransition();
  const totalIdeal = linhas
    .filter((l) => !l.pulada)
    .reduce((s, l) => s + l.ideal, 0);

  function salvar(form: FormData) {
    const dias: Record<string, string> = {};
    for (const l of linhas) dias[l.etapa] = String(form.get(l.etapa) ?? "");
    startTransition(async () => {
      const r = await salvarCronograma(projetoId, dias);
      if (r.ok) {
        toast.success("Cronograma salvo.");
        setEditando(false);
      } else toast.error(r.error);
    });
  }

  return (
    <section aria-labelledby="cronograma" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="cronograma" className={titulosecao}>
          Cronograma
        </h2>
        <span className="font-mono text-label-xs text-muted-foreground">
          {personalizado ? "ajustado neste projeto" : "padrão do tipo"} ·{" "}
          {totalIdeal} dias ideais
        </span>
      </div>

      <form action={salvar}>
        <table className="w-full text-body-sm">
          <thead>
            <tr className="text-left font-mono text-label-xs text-muted-foreground">
              <th scope="col" className="py-2 font-normal">
                Etapa
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Ideal
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Real
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const estourou = l.real !== null && !l.pulada && l.real > l.ideal;
              return (
                <tr
                  key={l.etapa}
                  className={cn(
                    "border-t border-border/60",
                    l.atual && "bg-foreground/[0.04]",
                  )}
                >
                  <th scope="row" className="py-2.5 pl-1 text-left font-normal">
                    {ETAPA_LABEL[l.etapa]}
                    {l.atual ? (
                      <span className="ml-2 font-mono text-label-xs text-muted-foreground">
                        agora
                      </span>
                    ) : null}
                  </th>
                  <td className="py-2.5 text-right tabular-nums">
                    {editando ? (
                      <>
                        <label htmlFor={`dias-${l.etapa}`} className="sr-only">
                          Dias ideais de {ETAPA_LABEL[l.etapa]}
                        </label>
                        <input
                          id={`dias-${l.etapa}`}
                          name={l.etapa}
                          type="number"
                          min={0}
                          max={365}
                          defaultValue={l.ideal}
                          className="min-h-9 w-16 rounded-sm border border-border bg-background px-2 text-right focus-visible:border-foreground focus-visible:outline-none"
                        />
                      </>
                    ) : (
                      `${l.ideal} d`
                    )}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 pr-1 text-right tabular-nums",
                      estourou
                        ? "font-medium text-red-300"
                        : "text-muted-foreground",
                    )}
                  >
                    {l.pulada
                      ? "pulada"
                      : l.real === null
                        ? "—"
                        : `${fmt(l.real)} d`}
                    {estourou ? (
                      <span className="sr-only"> (passou do ideal)</span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {previsao ? (
            <p className="text-body-sm">
              Pelo ritmo ideal, entrega em{" "}
              <strong className="tabular-nums">{previsao}</strong>
              {prazo ? (
                <span
                  className={cn(
                    estouraPrazo ? "text-red-300" : "text-muted-foreground",
                  )}
                >
                  {" "}
                  · prazo {prazo}
                  {estouraPrazo ? " (não fecha)" : ""}
                </span>
              ) : null}
            </p>
          ) : (
            <span />
          )}
          {editando ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditando(false)}
                className={botaoSecundario}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={pendente}
                className={botaoSecundario}
              >
                {pendente ? "Salvando…" : "Salvar dias"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditando(true)}
              className={botaoSecundario}
            >
              Ajustar dias
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
