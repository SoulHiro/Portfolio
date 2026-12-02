"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mudarEtapa } from "@/modules/projetos/actions/projeto-actions";
import {
  destinosPermitidos,
  ETAPA_LABEL,
  type Etapa,
  TRILHO,
} from "@/modules/projetos/constantes";

export interface CardProjeto {
  id: string;
  nome: string;
  cliente: string;
  etapa: Etapa;
  ultimaEtapaAtiva: Etapa | null;
  prazo: { texto: string; tom: "atrasado" | "perto" | "ok" } | null;
  checklist: string | null; // "4/9"
  valor: string;
}

const COLUNAS: Etapa[] = [...TRILHO, "pausado"];

export function QuadroProjetos({ cards }: { cards: CardProjeto[] }) {
  const [, startTransition] = useTransition();
  const [lista, mover] = useOptimistic(
    cards,
    (atual: CardProjeto[], m: { id: string; etapa: Etapa }) =>
      atual.map((c) =>
        c.id === m.id
          ? {
              ...c,
              etapa: m.etapa,
              ultimaEtapaAtiva:
                m.etapa === "pausado" ? c.etapa : c.ultimaEtapaAtiva,
            }
          : c,
      ),
  );
  const [arrastando, setArrastando] = useState<CardProjeto | null>(null);
  const [alvo, setAlvo] = useState<Etapa | null>(null);
  const permitidas = arrastando
    ? destinosPermitidos(arrastando.etapa, arrastando.ultimaEtapaAtiva)
    : null;

  function moverPara(card: CardProjeto, etapa: Etapa) {
    if (etapa === card.etapa) return;
    startTransition(async () => {
      mover({ id: card.id, etapa });
      const r = await mudarEtapa(card.id, etapa);
      if (!r.ok) toast.error(r.error);
      else toast.success(`${card.nome}: ${ETAPA_LABEL[etapa]}`);
    });
  }

  return (
    // Rolagem horizontal própria: 8 colunas não cabem na largura do painel
    <div className="-mx-4 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6">
      <div className="flex min-w-max gap-3">
        {COLUNAS.map((coluna) => {
          const daColuna = lista.filter((c) => c.etapa === coluna);
          const aceita = permitidas?.has(coluna) ?? false;
          const origem = arrastando?.etapa === coluna;
          return (
            <section
              key={coluna}
              aria-labelledby={`col-${coluna}`}
              onDragOver={(e) => {
                if (!aceita) return;
                e.preventDefault();
                setAlvo(coluna);
              }}
              onDragLeave={() => setAlvo((a) => (a === coluna ? null : a))}
              onDrop={(e) => {
                e.preventDefault();
                if (arrastando && aceita) moverPara(arrastando, coluna);
                setArrastando(null);
                setAlvo(null);
              }}
              className={cn(
                "flex w-64 shrink-0 flex-col gap-2 rounded-sm border p-2 transition-colors",
                alvo === coluna
                  ? "border-foreground bg-foreground/[0.06]"
                  : "border-border/60 bg-foreground/[0.02]",
                arrastando && !aceita && !origem && "opacity-40",
              )}
            >
              <h2
                id={`col-${coluna}`}
                className="flex items-center justify-between px-1.5 pt-1 text-label-md"
              >
                {ETAPA_LABEL[coluna]}
                <span className="font-mono text-label-xs text-muted-foreground tabular-nums">
                  {daColuna.length}
                </span>
              </h2>
              <ul className="flex min-h-24 flex-col gap-2">
                {daColuna.map((card) => {
                  const destinos = [
                    ...destinosPermitidos(card.etapa, card.ultimaEtapaAtiva),
                  ].filter((e) => e !== "cancelado");
                  return (
                    <li
                      key={card.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        setArrastando(card);
                      }}
                      onDragEnd={() => {
                        setArrastando(null);
                        setAlvo(null);
                      }}
                      className={cn(
                        "flex cursor-grab flex-col gap-2 rounded-sm border border-border/60 bg-background p-3 active:cursor-grabbing",
                        arrastando?.id === card.id && "opacity-50",
                      )}
                    >
                      <Link
                        href={`/admin/projetos/${card.id}`}
                        className="flex flex-col gap-0.5 hover:underline hover:decoration-border hover:underline-offset-4"
                      >
                        <span className="text-body-sm font-medium">
                          {card.nome}
                        </span>
                        <span className="truncate text-label-sm text-muted-foreground">
                          {card.cliente}
                        </span>
                      </Link>
                      <div className="flex items-center justify-between gap-2 font-mono text-label-xs tabular-nums">
                        <span
                          className={cn(
                            card.prazo?.tom === "atrasado" && "text-red-300",
                            card.prazo?.tom === "perto" && "text-amber-200",
                            (!card.prazo || card.prazo.tom === "ok") &&
                              "text-muted-foreground",
                          )}
                        >
                          {card.prazo?.texto ?? card.valor}
                        </span>
                        {card.checklist ? (
                          <span className="text-muted-foreground">
                            {card.checklist}
                          </span>
                        ) : null}
                      </div>
                      {/* Alternativa ao arrastar: teclado e celular */}
                      <label className="sr-only" htmlFor={`mover-${card.id}`}>
                        Mover {card.nome} para
                      </label>
                      <select
                        id={`mover-${card.id}`}
                        value=""
                        onChange={(e) => {
                          if (e.target.value)
                            moverPara(card, e.target.value as Etapa);
                        }}
                        className="min-h-9 rounded-sm border border-border/60 bg-background px-2 text-label-sm text-muted-foreground focus-visible:border-foreground focus-visible:outline-none"
                      >
                        <option value="">Mover para…</option>
                        {destinos.map((d) => (
                          <option key={d} value={d}>
                            {ETAPA_LABEL[d]}
                          </option>
                        ))}
                      </select>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
