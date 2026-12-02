import { ArrowUpRight, Check } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  type Etapa,
  etapasVisitadas,
  TRILHO,
} from "@/modules/projetos/constantes";
import { formatarDia } from "@/modules/projetos/formatar";
import { buscarAcompanhamento } from "@/modules/projetos/queries";

type Props = { params: Promise<{ token: string }> };

// Página só de leitura que o cliente abre pelo link. Nada de valores, notas ou cronograma interno.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acompanhamento do projeto",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Projeto em dólar = cliente de fora: a página sai em inglês
const TEXTOS = {
  pt: {
    kicker: "Acompanhamento do projeto",
    etapaAtual: "Etapa atual",
    entregas: "Entregas",
    feitas: (f: number, t: number) => `${f} de ${t} concluídas`,
    previsao: "Entrega prevista",
    entregue: "Entregue em",
    atualizado: "Atualizado em",
    links: { previa: "Ver a prévia", producao: "Ver o site no ar" },
    pausado: "Projeto pausado no momento. Qualquer dúvida, é só chamar.",
    precisamos: "Precisamos de você",
    precisamosTexto:
      "Estes itens estão esperando algo seu (texto, foto, acesso ou aprovação):",
    cancelado: "Este projeto foi encerrado.",
    rodape: "Feito por Victor M. Santos",
    etapas: {
      proposta: "Proposta",
      briefing: "Briefing",
      design: "Design",
      desenvolvimento: "Desenvolvimento",
      revisao: "Revisão",
      publicado: "No ar",
      manutencao: "Manutenção",
      pausado: "Pausado",
      cancelado: "Encerrado",
    } satisfies Record<Etapa, string>,
    descricao: {
      proposta: "Proposta enviada, aguardando sua aprovação.",
      briefing: "Reunindo textos, fotos e acessos para começar.",
      design: "Criando o visual e as telas.",
      desenvolvimento: "Programando o projeto.",
      revisao: "Prévia pronta para você revisar.",
      publicado: "Projeto no ar.",
      manutencao: "No ar, com manutenção mensal.",
    } as Partial<Record<Etapa, string>>,
  },
  en: {
    kicker: "Project status",
    etapaAtual: "Current stage",
    entregas: "Deliverables",
    feitas: (f: number, t: number) => `${f} of ${t} done`,
    previsao: "Expected delivery",
    entregue: "Delivered on",
    atualizado: "Updated on",
    links: { previa: "See the preview", producao: "See the live site" },
    pausado: "This project is paused for now. Reach out with any questions.",
    precisamos: "We need you",
    precisamosTexto:
      "These items are waiting on something from you (copy, photos, access or approval):",
    cancelado: "This project has been closed.",
    rodape: "Made by Victor M. Santos",
    etapas: {
      proposta: "Proposal",
      briefing: "Briefing",
      design: "Design",
      desenvolvimento: "Development",
      revisao: "Review",
      publicado: "Live",
      manutencao: "Maintenance",
      pausado: "Paused",
      cancelado: "Closed",
    } satisfies Record<Etapa, string>,
    descricao: {
      proposta: "Proposal sent, waiting for your approval.",
      briefing: "Gathering copy, photos and access to get started.",
      design: "Designing the look and the screens.",
      desenvolvimento: "Building the project.",
      revisao: "Preview ready for your review.",
      publicado: "The project is live.",
      manutencao: "Live, with monthly maintenance.",
    } as Partial<Record<Etapa, string>>,
  },
};

export default async function AcompanharPage({ params }: Props) {
  const { token } = await params;
  const p = await buscarAcompanhamento(token);
  if (!p) notFound();

  const t = p.moeda === "USD" ? TEXTOS.en : TEXTOS.pt;
  const visitadas = etapasVisitadas(p.textosDeEtapa, p.etapa);
  const referencia: Etapa =
    p.etapa === "pausado" || p.etapa === "cancelado"
      ? (p.ultimaEtapaAtiva ?? "proposta")
      : p.etapa;
  const iRef = TRILHO.indexOf(referencia as (typeof TRILHO)[number]);
  // Etapas puladas somem do trilho do cliente: ele vê só o caminho que o projeto fez
  const trilho = TRILHO.filter((e, i) => i >= iRef || visitadas.includes(e));
  const feitas = p.tarefas.filter((x) => x.feita).length;
  const noAr = p.etapa === "publicado" || p.etapa === "manutencao";
  const data = (d: Date) =>
    new Intl.DateTimeFormat(p.moeda === "USD" ? "en-US" : "pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "America/Sao_Paulo",
    }).format(d);

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-12 px-4 py-16 md:py-24">
      <header className="flex flex-col gap-3">
        <p className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase">
          {t.kicker}
        </p>
        <h1 className="font-display text-display-sm tracking-tight text-balance">
          {p.nome}
        </h1>
        <p className="text-body-md text-muted-foreground">
          {p.empresa ? `${p.cliente} · ${p.empresa}` : p.cliente}
        </p>
      </header>

      <section aria-labelledby="etapa" className="flex flex-col gap-5">
        <h2
          id="etapa"
          className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
        >
          {t.etapaAtual}
        </h2>
        <p className="font-display text-h2 italic">{t.etapas[p.etapa]}</p>
        <p className="text-body-md text-pretty">
          {p.etapa === "pausado"
            ? t.pausado
            : p.etapa === "cancelado"
              ? t.cancelado
              : t.descricao[p.etapa]}
        </p>

        <ol className="flex flex-col">
          {trilho.map((e) => {
            const i = TRILHO.indexOf(e);
            const feita = noAr
              ? i <= TRILHO.indexOf(p.etapa as (typeof TRILHO)[number])
              : i < iRef;
            const atual = e === referencia && !noAr;
            return (
              <li
                key={e}
                aria-current={atual ? "step" : undefined}
                className={cn(
                  "flex items-center gap-3 border-b border-border/60 py-3 text-body-md first:border-t",
                  !feita && !atual && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    feita && "border-foreground bg-foreground text-background",
                    atual && "border-foreground",
                    !feita && !atual && "border-border",
                  )}
                  aria-hidden="true"
                >
                  {feita ? (
                    <Check className="size-3.5" />
                  ) : atual ? (
                    <span className="size-2 rounded-full bg-foreground" />
                  ) : null}
                </span>
                {t.etapas[e]}
              </li>
            );
          })}
        </ol>
      </section>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {noAr && p.entregueEm ? (
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">{t.entregue}</dt>
            <dd className="text-body-md tabular-nums">
              {formatarDia(p.entregueEm)}
            </dd>
          </div>
        ) : p.prazo && p.etapa !== "cancelado" ? (
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">{t.previsao}</dt>
            <dd className="text-body-md tabular-nums">
              {formatarDia(p.prazo)}
            </dd>
          </div>
        ) : null}
        <div className="flex flex-col gap-1">
          <dt className="text-body-sm text-muted-foreground">{t.atualizado}</dt>
          <dd className="text-body-md tabular-nums">{data(p.atualizadoEm)}</dd>
        </div>
      </dl>

      {p.urlPrevia || p.urlProducao ? (
        <div className="flex flex-wrap gap-3">
          {[
            { href: p.urlProducao, label: t.links.producao },
            { href: noAr ? null : p.urlPrevia, label: t.links.previa },
          ]
            .filter((l): l is { href: string; label: string } =>
              Boolean(l.href),
            )
            .map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-label-md hover:border-foreground"
              >
                {l.label}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            ))}
        </div>
      ) : null}

      {/* O que está parado esperando o cliente vem antes de tudo: é o que ele pode destravar */}
      {p.tarefas.some((x) => x.status === "esperando") ? (
        <section
          aria-labelledby="precisamos"
          className="flex flex-col gap-3 rounded-sm border border-amber-300/40 bg-amber-300/[0.06] p-5"
        >
          <h2
            id="precisamos"
            className="text-body-md font-medium text-amber-100"
          >
            {t.precisamos}
          </h2>
          <p className="text-body-sm text-muted-foreground">
            {t.precisamosTexto}
          </p>
          <ul className="flex flex-col gap-1.5">
            {p.tarefas
              .filter((x) => x.status === "esperando")
              .map((x) => (
                <li
                  key={x.titulo}
                  className="flex items-start gap-2 text-body-sm"
                >
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-300"
                    aria-hidden="true"
                  />
                  {x.titulo}
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      {p.tarefas.length > 0 ? (
        <section aria-labelledby="entregas" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="entregas"
              className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
            >
              {t.entregas}
            </h2>
            <span className="font-mono text-label-xs text-muted-foreground tabular-nums">
              {t.feitas(feitas, p.tarefas.length)}
            </span>
          </div>
          <div
            className="h-1 overflow-hidden rounded-full bg-foreground/10"
            aria-hidden="true"
          >
            <div
              className="h-full bg-foreground"
              style={{ width: `${(feitas / p.tarefas.length) * 100}%` }}
            />
          </div>
          <ul className="flex flex-col">
            {p.tarefas.map((x) => (
              <li
                key={x.titulo}
                className={cn(
                  "flex items-center gap-3 border-b border-border/60 py-2.5 text-body-sm first:border-t",
                  x.feita ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {x.feita ? (
                  <Check className="size-4 shrink-0" aria-label="ok" />
                ) : (
                  <span
                    className="size-4 shrink-0 rounded-full border border-border"
                    aria-hidden="true"
                  />
                )}
                {x.titulo}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="mt-auto pt-8 font-mono text-label-xs text-muted-foreground">
        <a
          href="https://victormts.dev"
          className="underline decoration-border underline-offset-4 hover:text-foreground"
        >
          {t.rodape}
        </a>
      </footer>
    </main>
  );
}
