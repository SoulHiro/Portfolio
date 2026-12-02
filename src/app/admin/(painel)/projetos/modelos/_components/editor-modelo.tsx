"use client";

import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  restaurarModelo,
  salvarModelo,
} from "@/modules/projetos/actions/projeto-actions";
import {
  ETAPA_LABEL,
  ETAPAS_COM_TEMPO,
  type EtapaComTempo,
  TIPO_LABEL,
  type TipoProjeto,
} from "@/modules/projetos/constantes";
import {
  botaoPrimario,
  botaoSecundario,
  campo,
  titulosecao,
} from "../../../_components/campos";

interface Props {
  tipo: TipoProjeto;
  checklist: string[];
  cronograma: Record<EtapaComTempo, number>;
  personalizado: boolean;
}

// Cada item ganha um id local estável: a lista muda de ordem sem o React confundir os campos
let proximoId = 0;
const comId = (titulo: string) => ({ id: ++proximoId, titulo });

const botaoIcone =
  "inline-flex size-9 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30";

export function EditorModelo({
  tipo,
  checklist,
  cronograma,
  personalizado,
}: Props) {
  const [itens, setItens] = useState(() => checklist.map(comId));
  const [dias, setDias] = useState(cronograma);
  const [novo, setNovo] = useState("");
  const [salvando, startSalvar] = useTransition();
  const [restaurando, startRestaurar] = useTransition();

  function mover(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= itens.length) return;
    const lista = [...itens];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    setItens(lista);
  }

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const titulo = novo.trim();
    if (!titulo) return;
    setItens([...itens, comId(titulo)]);
    setNovo("");
  }

  function salvar() {
    const lista = itens.map((i) => i.titulo.trim()).filter(Boolean);
    startSalvar(async () => {
      const r = await salvarModelo({
        tipo,
        checklist: lista,
        cronograma: dias,
      });
      if (r.ok) toast.success(`Modelo de ${TIPO_LABEL[tipo]} salvo.`);
      else toast.error(r.error);
    });
  }

  function restaurar() {
    startRestaurar(async () => {
      const r = await restaurarModelo(tipo);
      if (r.ok) toast.success("Voltou para o padrão.");
      else toast.error(r.error);
    });
  }

  const total = ETAPAS_COM_TEMPO.reduce((s, e) => s + dias[e], 0);

  return (
    <div className="flex flex-col gap-10">
      <section
        aria-labelledby="modelo-checklist"
        className="flex flex-col gap-4"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="modelo-checklist" className={titulosecao}>
            Checklist
          </h2>
          <span className="font-mono text-label-xs text-muted-foreground tabular-nums">
            {itens.length} {itens.length === 1 ? "tarefa" : "tarefas"}
          </span>
        </div>

        <ol className="flex flex-col">
          {itens.map((item, i) => (
            <li
              key={item.id}
              className="flex items-center gap-1 border-b border-border/60 py-1.5 first:border-t"
            >
              <span className="w-7 shrink-0 font-mono text-label-xs text-muted-foreground tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <label htmlFor={`item-${item.id}`} className="sr-only">
                Tarefa {i + 1}
              </label>
              <input
                id={`item-${item.id}`}
                value={item.titulo}
                maxLength={200}
                onChange={(e) =>
                  setItens(
                    itens.map((x) =>
                      x.id === item.id ? { ...x, titulo: e.target.value } : x,
                    ),
                  )
                }
                className="min-h-10 flex-1 rounded-sm border border-transparent bg-transparent px-2 text-body-sm hover:border-border focus-visible:border-foreground focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={() => mover(i, -1)}
                disabled={i === 0}
                aria-label={`Subir ${item.titulo}`}
                className={botaoIcone}
              >
                <ChevronUp className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => mover(i, 1)}
                disabled={i === itens.length - 1}
                aria-label={`Descer ${item.titulo}`}
                className={botaoIcone}
              >
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setItens(itens.filter((x) => x.id !== item.id))}
                aria-label={`Remover ${item.titulo}`}
                className={`${botaoIcone} hover:text-destructive`}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>

        <form onSubmit={adicionar} className="flex gap-2">
          <label htmlFor="nova-tarefa-modelo" className="sr-only">
            Nova tarefa do modelo
          </label>
          <input
            id="nova-tarefa-modelo"
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            maxLength={200}
            placeholder="Nova tarefa"
            className={campo}
          />
          <button type="submit" className={botaoSecundario}>
            <Plus className="size-4" aria-hidden="true" />
            Adicionar
          </button>
        </form>
      </section>

      <section aria-labelledby="modelo-dias" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="modelo-dias" className={titulosecao}>
            Dias ideais por etapa
          </h2>
          <span className="font-mono text-label-xs text-muted-foreground tabular-nums">
            {total} dias no total
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ETAPAS_COM_TEMPO.map((e) => (
            <div key={e} className="flex flex-col gap-1.5">
              <label
                htmlFor={`dias-${e}`}
                className="text-label-sm text-muted-foreground"
              >
                {ETAPA_LABEL[e]}
              </label>
              <input
                id={`dias-${e}`}
                type="number"
                min={0}
                max={365}
                value={dias[e]}
                onChange={(ev) =>
                  setDias({
                    ...dias,
                    [e]: Math.max(
                      0,
                      Math.min(365, Number(ev.target.value) || 0),
                    ),
                  })
                }
                className={campo}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-6">
        <button
          type="button"
          onClick={salvar}
          disabled={salvando}
          className={botaoPrimario}
        >
          {salvando ? "Salvando…" : `Salvar modelo de ${TIPO_LABEL[tipo]}`}
        </button>
        {personalizado ? (
          <button
            type="button"
            onClick={restaurar}
            disabled={restaurando}
            className={botaoSecundario}
          >
            {restaurando ? "Restaurando…" : "Voltar ao padrão"}
          </button>
        ) : (
          <span className="text-body-sm text-muted-foreground">
            Usando o padrão.
          </span>
        )}
      </div>
    </div>
  );
}
