import Link from "next/link";
import { cn } from "@/lib/utils";
import { TIPO_LABEL } from "@/modules/projetos/constantes";
import { formatarDinheiro, infoPrazo } from "@/modules/projetos/formatar";
import {
  ABAS_PROJETO,
  type AbaProjeto,
  contarPorAba,
  listarProjetos,
  resumoProjetos,
} from "@/modules/projetos/queries";
import { botaoPrimario, botaoSecundario, campo } from "../_components/campos";
import { EtapaBadge, PrazoTexto } from "../_components/etapa-badge";
import { QuadroProjetos } from "./_components/quadro-projetos";

export const metadata = { title: "Projetos" };

type Props = {
  searchParams: Promise<{ aba?: string; busca?: string; visao?: string }>;
};

const ABA_LABEL: Record<AbaProjeto, string> = {
  andamento: "Em andamento",
  "no-ar": "No ar",
  pausados: "Pausados",
  cancelados: "Cancelados",
  todos: "Todos",
};

export default async function ProjetosPage({ searchParams }: Props) {
  const sp = await searchParams;
  const aba = ABAS_PROJETO.includes(sp.aba as AbaProjeto)
    ? (sp.aba as AbaProjeto)
    : "andamento";
  const busca = sp.busca?.trim() || undefined;
  const quadro = sp.visao === "quadro";

  // No quadro aparecem todos (menos cancelados), cada um na coluna da sua etapa
  const [lista, contagem, resumo] = await Promise.all([
    listarProjetos(quadro ? "todos" : aba, busca),
    contarPorAba(),
    resumoProjetos(),
  ]);

  const hrefAba = (a: AbaProjeto) => {
    const q = new URLSearchParams();
    if (a !== "andamento") q.set("aba", a);
    if (busca) q.set("busca", busca);
    const qs = q.toString();
    return qs ? `/admin/projetos?${qs}` : "/admin/projetos";
  };

  const mensalidades =
    resumo.mensalidades.length > 0
      ? resumo.mensalidades
          .map((m) => formatarDinheiro(m.soma, m.moeda))
          .join(" + ")
      : "—";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-h2 tracking-tight">Projetos</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/projetos/modelos" className={botaoSecundario}>
            Modelos
          </Link>
          <Link href="/admin/projetos/novo" className={botaoPrimario}>
            Novo projeto
          </Link>
        </div>
      </div>

      {/* Os três números que respondem "como estou?" */}
      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 sm:grid-cols-3">
        <div className="flex flex-col gap-1 bg-background p-5">
          <dt className="text-body-sm text-muted-foreground">Em andamento</dt>
          <dd className="font-display text-h2 tabular-nums">
            {resumo.emAndamento}
          </dd>
        </div>
        <div className="flex flex-col gap-1 bg-background p-5">
          <dt className="text-body-sm text-muted-foreground">Atrasados</dt>
          <dd
            className={cn(
              "font-display text-h2 tabular-nums",
              resumo.atrasados > 0 && "text-red-300",
            )}
          >
            {resumo.atrasados}
          </dd>
        </div>
        <div className="flex flex-col gap-1 bg-background p-5">
          <dt className="text-body-sm text-muted-foreground">
            Mensalidades ativas
          </dt>
          <dd className="font-display text-h2 tabular-nums">{mensalidades}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Modo de ver"
          className="flex rounded-sm border border-border/60 p-0.5"
        >
          {[
            {
              href: busca
                ? `/admin/projetos?busca=${encodeURIComponent(busca)}`
                : "/admin/projetos",
              label: "Lista",
              ativo: !quadro,
            },
            {
              href: `/admin/projetos?visao=quadro${busca ? `&busca=${encodeURIComponent(busca)}` : ""}`,
              label: "Quadro",
              ativo: quadro,
            },
          ].map((v) => (
            <Link
              key={v.label}
              href={v.href}
              aria-current={v.ativo ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-sm px-4 text-label-md transition-colors",
                v.ativo
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </Link>
          ))}
        </nav>
      </div>

      {quadro ? (
        <>
          <form method="get" action="/admin/projetos" className="flex gap-3">
            <input type="hidden" name="visao" value="quadro" />
            <label htmlFor="busca-quadro" className="sr-only">
              Buscar projeto ou cliente
            </label>
            <input
              id="busca-quadro"
              name="busca"
              type="search"
              defaultValue={busca}
              placeholder="Projeto, cliente ou empresa"
              className={campo}
            />
            <button type="submit" className={botaoSecundario}>
              Buscar
            </button>
          </form>
          <QuadroProjetos
            cards={lista
              .filter(({ projeto: p }) => p.etapa !== "cancelado")
              .map(
                ({
                  projeto: p,
                  clienteNome,
                  clienteEmpresa,
                  tarefasTotal,
                  tarefasFeitas,
                }) => ({
                  id: p.id,
                  nome: p.nome,
                  cliente: clienteEmpresa ?? clienteNome,
                  etapa: p.etapa,
                  ultimaEtapaAtiva: p.ultimaEtapaAtiva,
                  // Publicado, em manutenção ou pausado: prazo não é o que importa ali
                  prazo: ["publicado", "manutencao", "pausado"].includes(
                    p.etapa,
                  )
                    ? null
                    : infoPrazo(p.prazo),
                  checklist:
                    tarefasTotal > 0
                      ? `${tarefasFeitas}/${tarefasTotal}`
                      : null,
                  valor: formatarDinheiro(p.valorCentavos, p.moeda),
                }),
              )}
          />
        </>
      ) : (
        <>
          <nav
            aria-label="Filtrar projetos"
            className="-mx-4 overflow-x-auto px-4"
          >
            <ul className="flex min-w-max gap-1 border-b border-border/60">
              {ABAS_PROJETO.map((a) => {
                const ativa = a === aba;
                return (
                  <li key={a}>
                    <Link
                      href={hrefAba(a)}
                      aria-current={ativa ? "page" : undefined}
                      className={cn(
                        "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-label-md transition-colors",
                        ativa
                          ? "border-foreground text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {ABA_LABEL[a]}
                      <span className="font-mono text-label-xs tabular-nums opacity-70">
                        {contagem[a]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <form method="get" action="/admin/projetos" className="flex gap-3">
            {aba !== "andamento" ? (
              <input type="hidden" name="aba" value={aba} />
            ) : null}
            <label htmlFor="busca" className="sr-only">
              Buscar projeto ou cliente
            </label>
            <input
              id="busca"
              name="busca"
              type="search"
              defaultValue={busca}
              placeholder="Projeto, cliente ou empresa"
              className={campo}
            />
            <button type="submit" className={botaoSecundario}>
              Buscar
            </button>
          </form>

          {lista.length === 0 ? (
            <div className="rounded-sm border border-dashed border-border px-6 py-16 text-center">
              <p className="text-body-md">
                {contagem.todos === 0
                  ? "Nenhum projeto ainda."
                  : "Nenhum projeto nesta aba."}
              </p>
              <p className="mt-1 text-body-sm text-muted-foreground">
                {contagem.todos === 0
                  ? "Abra um contato e use “Virar cliente”, ou crie um cliente e adicione um projeto."
                  : "Tente outra aba ou limpe a busca."}
              </p>
            </div>
          ) : (
            <ul className="flex flex-col">
              {lista.map(
                ({
                  projeto: p,
                  clienteNome,
                  clienteEmpresa,
                  tarefasTotal,
                  tarefasFeitas,
                  proximaTarefa,
                }) => {
                  const prazo = infoPrazo(p.prazo);
                  const mostrarPrazo =
                    p.etapa !== "publicado" &&
                    p.etapa !== "manutencao" &&
                    p.etapa !== "cancelado";
                  return (
                    <li
                      key={p.id}
                      className="border-b border-border/60 first:border-t"
                    >
                      <Link
                        href={`/admin/projetos/${p.id}`}
                        className="grid grid-cols-1 gap-2 px-1 py-4 transition-colors hover:bg-foreground/[0.03] md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:px-3"
                      >
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-body-md font-medium">
                            {p.nome}
                          </span>
                          <span className="truncate text-body-sm text-muted-foreground">
                            {clienteEmpresa
                              ? `${clienteNome} · ${clienteEmpresa}`
                              : clienteNome}{" "}
                            · {TIPO_LABEL[p.tipo]}
                          </span>
                          {/* O que fazer agora, sem abrir o projeto */}
                          {proximaTarefa &&
                          p.etapa !== "cancelado" &&
                          p.etapa !== "manutencao" ? (
                            <span className="mt-1 truncate font-mono text-label-xs text-muted-foreground">
                              próximo: {proximaTarefa}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-body-sm">
                          {mostrarPrazo ? (
                            <PrazoTexto info={prazo} />
                          ) : (
                            <span className="text-muted-foreground">
                              {p.etapa === "manutencao"
                                ? `${formatarDinheiro(p.mensalidadeCentavos, p.moeda)}/mês`
                                : "—"}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-3 font-mono text-label-xs text-muted-foreground tabular-nums">
                          {tarefasTotal > 0 ? (
                            <span title="Checklist">
                              {tarefasFeitas}/{tarefasTotal}
                            </span>
                          ) : null}
                          <span>
                            {formatarDinheiro(p.valorCentavos, p.moeda)}
                          </span>
                        </span>
                        <EtapaBadge etapa={p.etapa} />
                      </Link>
                    </li>
                  );
                },
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
