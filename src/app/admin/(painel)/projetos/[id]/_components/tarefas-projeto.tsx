"use client";

import { Pencil, Plus } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mudarStatusTarefa } from "@/modules/projetos/actions/projeto-actions";
import {
  STATUS_TAREFA,
  STATUS_TAREFA_LABEL,
  type StatusTarefa,
} from "@/modules/projetos/constantes";
import { formatarDia } from "@/modules/projetos/formatar";
import { botaoPrimario, botaoSecundario } from "../../../_components/campos";
import {
  DialogoSprint,
  DialogoTarefa,
  type SprintUI,
  type TarefaUI,
} from "./dialogos-tarefa";

type Visao = "quadro" | "sprints" | "timeline";
// Filtro de sprint do quadro: todas, sem sprint ou o id de uma sprint
type FiltroSprint = "todas" | "backlog" | string;

interface Props {
  projetoId: string;
  tarefas: TarefaUI[];
  sprints: SprintUI[];
  hoje: string;
  prazo: string | null;
  inicioProjeto: string | null;
}

const COR_STATUS: Record<StatusTarefa, string> = {
  a_fazer: "bg-foreground/15",
  fazendo: "bg-sky-300",
  esperando: "bg-amber-300",
  feito: "bg-emerald-400/70",
};

// Sprint "atual": a que contém hoje; senão a próxima a começar; senão a última
function sprintAtual(sprints: SprintUI[], hoje: string): string | null {
  const agora = sprints.find(
    (s) => s.inicio && s.fim && s.inicio <= hoje && hoje <= s.fim,
  );
  if (agora) return agora.id;
  const proxima = sprints.find((s) => s.inicio && s.inicio > hoje);
  return proxima?.id ?? sprints.at(-1)?.id ?? null;
}

export function TarefasProjeto({
  projetoId,
  tarefas,
  sprints,
  hoje,
  prazo,
  inicioProjeto,
}: Props) {
  const [visao, setVisao] = useState<Visao>("quadro");
  const [filtro, setFiltro] = useState<FiltroSprint>(
    () => sprintAtual(sprints, hoje) ?? "todas",
  );
  const [editando, setEditando] = useState<TarefaUI | null>(null);
  const [criando, setCriando] = useState<null | {
    sprintId: string | null;
    status: StatusTarefa;
  }>(null);
  const [sprintEditando, setSprintEditando] = useState<
    SprintUI | null | "nova"
  >(null);
  const [, startTransition] = useTransition();
  const [lista, mover] = useOptimistic(
    tarefas,
    (atual: TarefaUI[], m: { id: string; status: StatusTarefa }) =>
      atual.map((t) => (t.id === m.id ? { ...t, status: m.status } : t)),
  );
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<StatusTarefa | null>(null);

  const nomeSprint = new Map(sprints.map((s) => [s.id, s.nome]));
  const visiveis = lista.filter((t) =>
    filtro === "todas"
      ? true
      : filtro === "backlog"
        ? !t.sprintId
        : t.sprintId === filtro,
  );
  const feitas = lista.filter((t) => t.status === "feito").length;

  function moverPara(id: string, status: StatusTarefa) {
    const t = lista.find((x) => x.id === id);
    if (!t || t.status === status) return;
    startTransition(async () => {
      mover({ id, status });
      const r = await mudarStatusTarefa(projetoId, id, status);
      if (!r.ok) toast.error(r.error);
    });
  }

  const novaSprintPadrao =
    filtro !== "todas" && filtro !== "backlog"
      ? filtro
      : (sprintAtual(sprints, hoje) ?? null);

  return (
    <div className="flex flex-col gap-5">
      {/* Barra: visão à esquerda, filtro e ações à direita */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex rounded-sm border border-border/60 p-0.5"
          role="tablist"
          aria-label="Como ver as tarefas"
        >
          {(["quadro", "sprints", "timeline"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={visao === v}
              onClick={() => setVisao(v)}
              className={cn(
                "inline-flex min-h-10 items-center rounded-sm px-4 text-label-md capitalize transition-colors",
                visao === v
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v === "quadro"
                ? "Quadro"
                : v === "sprints"
                  ? "Sprints"
                  : "Timeline"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visao === "quadro" ? (
            <>
              <label htmlFor="filtro-sprint" className="sr-only">
                Filtrar por sprint
              </label>
              <select
                id="filtro-sprint"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                className="min-h-11 rounded-sm border border-border bg-background px-3 text-label-md focus-visible:border-foreground focus-visible:outline-none"
              >
                <option value="todas">Todas as tarefas</option>
                {sprints.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
                <option value="backlog">Sem sprint (backlog)</option>
              </select>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSprintEditando("nova")}
              className={botaoSecundario}
            >
              <Plus className="size-4" aria-hidden="true" />
              Sprint
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setCriando({ sprintId: novaSprintPadrao, status: "a_fazer" })
            }
            className={botaoPrimario}
          >
            <Plus className="size-4" aria-hidden="true" />
            Tarefa
          </button>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border px-6 py-12 text-center">
          <p className="text-body-md">Nenhuma tarefa ainda.</p>
          <p className="mt-1 text-body-sm text-muted-foreground">
            Crie as tarefas e, se quiser, agrupe em sprints de uma ou duas
            semanas.
          </p>
        </div>
      ) : visao === "quadro" ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-2">
          <div className="grid min-w-[56rem] grid-cols-4 gap-3">
            {STATUS_TAREFA.map((status) => {
              const daColuna = visiveis.filter((t) => t.status === status);
              return (
                <section
                  key={status}
                  aria-labelledby={`col-${status}`}
                  onDragOver={(e) => {
                    if (!arrastando) return;
                    e.preventDefault();
                    setAlvo(status);
                  }}
                  onDragLeave={() => setAlvo((a) => (a === status ? null : a))}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (arrastando) moverPara(arrastando, status);
                    setArrastando(null);
                    setAlvo(null);
                  }}
                  className={cn(
                    "flex min-h-48 flex-col gap-2 rounded-sm border p-2 transition-colors",
                    alvo === status
                      ? "border-foreground bg-foreground/[0.06]"
                      : "border-border/60 bg-foreground/[0.02]",
                  )}
                >
                  <h3
                    id={`col-${status}`}
                    className="flex items-center gap-2 px-1.5 pt-1 text-label-md"
                  >
                    <span
                      className={cn("size-2 rounded-full", COR_STATUS[status])}
                      aria-hidden="true"
                    />
                    {STATUS_TAREFA_LABEL[status]}
                    <span className="ml-auto font-mono text-label-xs text-muted-foreground tabular-nums">
                      {daColuna.length}
                    </span>
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {daColuna.map((t) => {
                      const atrasada =
                        t.fim && t.status !== "feito" && t.fim < hoje;
                      return (
                        <li
                          key={t.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            setArrastando(t.id);
                          }}
                          onDragEnd={() => {
                            setArrastando(null);
                            setAlvo(null);
                          }}
                          className={cn(
                            "cursor-grab active:cursor-grabbing",
                            arrastando === t.id && "opacity-50",
                          )}
                        >
                          {/* O card inteiro é um botão: abre a tarefa (e funciona no teclado) */}
                          <button
                            type="button"
                            onClick={() => setEditando(t)}
                            className="flex w-full flex-col gap-1.5 rounded-sm border border-border/60 bg-background p-3 text-left transition-colors hover:border-foreground/40"
                          >
                            <span
                              className={cn(
                                "text-body-sm",
                                t.status === "feito" &&
                                  "text-muted-foreground line-through",
                              )}
                            >
                              {t.titulo}
                            </span>
                            {(t.sprintId && filtro === "todas") || t.fim ? (
                              <span className="flex items-center justify-between gap-2 font-mono text-label-xs text-muted-foreground">
                                <span className="truncate">
                                  {t.sprintId && filtro === "todas"
                                    ? nomeSprint.get(t.sprintId)
                                    : ""}
                                </span>
                                {t.fim ? (
                                  <span
                                    className={cn(atrasada && "text-red-300")}
                                  >
                                    {formatarDia(t.fim).slice(0, 5)}
                                  </span>
                                ) : null}
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    onClick={() =>
                      setCriando({
                        sprintId:
                          filtro !== "todas" && filtro !== "backlog"
                            ? filtro
                            : null,
                        status,
                      })
                    }
                    className="mt-auto inline-flex min-h-10 items-center gap-1.5 rounded-sm px-2 text-label-sm text-muted-foreground hover:text-foreground"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Adicionar
                  </button>
                </section>
              );
            })}
          </div>
        </div>
      ) : visao === "sprints" ? (
        <div className="flex flex-col gap-6">
          {[...sprints, null].map((s) => {
            const daSprint = lista.filter((t) =>
              s ? t.sprintId === s.id : !t.sprintId,
            );
            if (!s && daSprint.length === 0) return null;
            const feitasSprint = daSprint.filter(
              (t) => t.status === "feito",
            ).length;
            const atual =
              s?.inicio && s.fim && s.inicio <= hoje && hoje <= s.fim;
            return (
              <section
                key={s?.id ?? "backlog"}
                aria-label={s?.nome ?? "Backlog"}
                className={cn(
                  "rounded-sm border p-4",
                  atual ? "border-foreground/40" : "border-border/60",
                )}
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="flex items-center gap-2 text-body-md font-medium">
                      {s?.nome ?? "Backlog"}
                      {atual ? (
                        <span className="rounded-sm bg-foreground px-1.5 py-0.5 font-mono text-label-xs text-background">
                          agora
                        </span>
                      ) : null}
                    </h3>
                    <p className="font-mono text-label-xs text-muted-foreground">
                      {s
                        ? s.inicio || s.fim
                          ? `${formatarDia(s.inicio)} → ${formatarDia(s.fim)}`
                          : "sem datas"
                        : "tarefas sem sprint"}
                      {daSprint.length
                        ? ` · ${feitasSprint}/${daSprint.length} feitas`
                        : ""}
                    </p>
                    {s?.objetivo ? (
                      <p className="mt-1 text-body-sm text-muted-foreground">
                        {s.objetivo}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {s ? (
                      <button
                        type="button"
                        onClick={() => setSprintEditando(s)}
                        aria-label={`Editar ${s.nome}`}
                        className="inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        setCriando({
                          sprintId: s?.id ?? null,
                          status: "a_fazer",
                        })
                      }
                      aria-label={`Nova tarefa em ${s?.nome ?? "Backlog"}`}
                      className="inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </header>
                {daSprint.length > 0 ? (
                  <ul className="mt-3 flex flex-col">
                    {daSprint.map((t) => (
                      <li key={t.id} className="border-t border-border/60">
                        <button
                          type="button"
                          onClick={() => setEditando(t)}
                          className="flex min-h-11 w-full items-center gap-3 py-2 text-left hover:bg-foreground/[0.03]"
                        >
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              COR_STATUS[t.status],
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              "flex-1 text-body-sm",
                              t.status === "feito" &&
                                "text-muted-foreground line-through",
                            )}
                          >
                            {t.titulo}
                          </span>
                          <span className="font-mono text-label-xs text-muted-foreground">
                            {STATUS_TAREFA_LABEL[t.status]}
                            {t.fim
                              ? ` · ${formatarDia(t.fim).slice(0, 5)}`
                              : ""}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-body-sm text-muted-foreground">
                    Nenhuma tarefa nesta sprint.
                  </p>
                )}
              </section>
            );
          })}
          {sprints.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Nenhuma sprint ainda. Uma sprint é um bloco curto de trabalho (uma
              ou duas semanas) com um objetivo.
            </p>
          ) : null}
        </div>
      ) : (
        <Timeline
          tarefas={lista}
          sprints={sprints}
          hoje={hoje}
          prazo={prazo}
          inicioProjeto={inicioProjeto}
          abrir={setEditando}
        />
      )}

      <p className="font-mono text-label-xs text-muted-foreground tabular-nums">
        {feitas}/{lista.length} tarefas feitas
      </p>

      <DialogoTarefa
        projetoId={projetoId}
        tarefa={editando}
        sprints={sprints}
        aberto={editando !== null || criando !== null}
        aoMudar={(v) => {
          if (!v) {
            setEditando(null);
            setCriando(null);
          }
        }}
        sprintPadrao={criando?.sprintId}
        statusPadrao={criando?.status}
      />
      <DialogoSprint
        projetoId={projetoId}
        sprint={sprintEditando === "nova" ? null : sprintEditando}
        sugestaoNome={`Sprint ${sprints.length + 1}`}
        aberto={sprintEditando !== null}
        aoMudar={(v) => !v && setSprintEditando(null)}
      />
    </div>
  );
}

// ─── Timeline (Gantt) ──────────────────────────────────────────────────────

const DIA = 86_400_000;
const dias = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / DIA);
const somar = (d: string, n: number) =>
  new Date(Date.parse(d) + n * DIA).toISOString().slice(0, 10);

function Timeline({
  tarefas,
  sprints,
  hoje,
  prazo,
  inicioProjeto,
  abrir,
}: {
  tarefas: TarefaUI[];
  sprints: SprintUI[];
  hoje: string;
  prazo: string | null;
  inicioProjeto: string | null;
  abrir: (t: TarefaUI) => void;
}) {
  // Uma tarefa sem datas usa as datas da sprint dela
  const sprintPorId = new Map(sprints.map((s) => [s.id, s]));
  const periodo = (t: TarefaUI) => {
    const s = t.sprintId ? sprintPorId.get(t.sprintId) : undefined;
    const inicio = t.inicio ?? s?.inicio ?? t.fim ?? null;
    const fim = t.fim ?? s?.fim ?? t.inicio ?? null;
    return inicio && fim ? { inicio, fim } : null;
  };

  const datas = [
    hoje,
    prazo,
    inicioProjeto,
    ...sprints.flatMap((s) => [s.inicio, s.fim]),
    ...tarefas.flatMap((t) => [t.inicio, t.fim]),
  ].filter((d): d is string => Boolean(d));
  const comeco = somar(
    datas.reduce((a, b) => (a < b ? a : b)),
    -2,
  );
  const fimTotal = somar(
    datas.reduce((a, b) => (a > b ? a : b)),
    3,
  );
  const total = Math.max(dias(comeco, fimTotal), 14);
  const pos = (d: string) => `${(dias(comeco, d) / total) * 100}%`;
  const largura = (a: string, b: string) =>
    `${(Math.max(dias(a, b) + 1, 1) / total) * 100}%`;

  // Marcas de semana (cada segunda-feira)
  const semanas: string[] = [];
  for (let i = 0; i <= total; i++) {
    const d = somar(comeco, i);
    if (new Date(`${d}T12:00:00Z`).getUTCDay() === 1) semanas.push(d);
  }

  const grupos = [
    ...sprints.map((s) => ({
      s,
      ts: tarefas.filter((t) => t.sprintId === s.id),
    })),
    {
      s: null,
      ts: tarefas.filter((t) => !t.sprintId),
    },
  ].filter((g) => g.s || g.ts.length);
  const semData = tarefas.filter((t) => !periodo(t));

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-4 overflow-x-auto px-4">
        <div className="min-w-[48rem]">
          {/* Régua de semanas */}
          <div className="grid grid-cols-[12rem_1fr] border-b border-border/60 pb-2">
            <span />
            <div className="relative h-5">
              {semanas.map((d) => (
                <span
                  key={d}
                  className="absolute -translate-x-1/2 font-mono text-label-xs text-muted-foreground"
                  style={{ left: pos(d) }}
                >
                  {formatarDia(d).slice(0, 5)}
                </span>
              ))}
            </div>
          </div>

          <div className="relative">
            {/* Linhas de semana, hoje e prazo atravessam todas as faixas */}
            <div className="pointer-events-none absolute inset-y-0 left-48 right-0">
              {semanas.map((d) => (
                <div
                  key={d}
                  aria-hidden="true"
                  className="absolute inset-y-0 border-l border-dashed border-foreground/15"
                  style={{ left: pos(d) }}
                />
              ))}
              <div
                className="absolute inset-y-0 w-px bg-foreground/60"
                style={{ left: pos(hoje) }}
              >
                <span className="absolute -top-0.5 left-1 font-mono text-label-xs text-foreground">
                  hoje
                </span>
              </div>
              {prazo ? (
                <div
                  className="absolute inset-y-0 w-px bg-red-300/70"
                  style={{ left: pos(prazo) }}
                >
                  <span className="absolute top-4 left-1 font-mono text-label-xs text-red-300">
                    prazo
                  </span>
                </div>
              ) : null}
            </div>

            {grupos.map(({ s, ts }) => (
              <div
                key={s?.id ?? "backlog"}
                className="border-b border-border/40 py-2"
              >
                <div className="grid grid-cols-[12rem_1fr] items-center">
                  <span className="flex items-baseline gap-2 truncate pr-3 text-label-md font-medium">
                    {s?.nome ?? "Backlog"}
                    {ts.length > 0 ? (
                      <span className="font-mono text-label-xs font-normal text-muted-foreground tabular-nums">
                        {ts.filter((t) => t.status === "feito").length}/
                        {ts.length}
                      </span>
                    ) : null}
                  </span>
                  <div className="relative h-6">
                    {s?.inicio && s.fim ? (
                      // Barra da sprint = período dela; o verde enche conforme as tarefas são feitas
                      <div
                        className="absolute inset-y-1 overflow-hidden rounded-sm border border-foreground/30 bg-foreground/[0.06]"
                        style={{
                          left: pos(s.inicio),
                          width: largura(s.inicio, s.fim),
                        }}
                        title={`${s.nome}: ${formatarDia(s.inicio)} → ${formatarDia(s.fim)} · ${ts.filter((t) => t.status === "feito").length} de ${ts.length} tarefas feitas`}
                      >
                        <div
                          className="h-full bg-emerald-400/50"
                          style={{
                            width: `${ts.length ? (ts.filter((t) => t.status === "feito").length / ts.length) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
                {ts
                  .filter((t) => periodo(t))
                  .map((t) => {
                    const p = periodo(t);
                    if (!p) return null;
                    return (
                      <div
                        key={t.id}
                        className="grid grid-cols-[12rem_1fr] items-center"
                      >
                        <button
                          type="button"
                          onClick={() => abrir(t)}
                          className="truncate py-1 pr-3 pl-3 text-left text-label-sm text-muted-foreground hover:text-foreground"
                        >
                          {t.titulo}
                        </button>
                        <div className="relative h-6">
                          <button
                            type="button"
                            onClick={() => abrir(t)}
                            aria-label={`${t.titulo}: ${STATUS_TAREFA_LABEL[t.status]}, ${formatarDia(p.inicio)} a ${formatarDia(p.fim)}`}
                            className={cn(
                              "absolute inset-y-1.5 rounded-sm",
                              COR_STATUS[t.status],
                            )}
                            style={{
                              left: pos(p.inicio),
                              width: largura(p.inicio, p.fim),
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-label-xs text-muted-foreground">
        {STATUS_TAREFA.map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span
              className={cn("size-2 rounded-full", COR_STATUS[s])}
              aria-hidden="true"
            />
            {STATUS_TAREFA_LABEL[s]}
          </span>
        ))}
      </div>

      {semData.length > 0 ? (
        <p className="text-body-sm text-muted-foreground">
          {semData.length}{" "}
          {semData.length === 1 ? "tarefa sem data" : "tarefas sem data"} (nem
          na tarefa nem na sprint) não{" "}
          {semData.length === 1 ? "aparece" : "aparecem"} aqui.
        </p>
      ) : null}
    </div>
  );
}
