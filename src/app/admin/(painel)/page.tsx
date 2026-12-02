import Link from "next/link";
import { ORIGENS, type Origem, STATUS, type Status } from "@/db/schema";
import { cn } from "@/lib/utils";
import { formatarDataCurta } from "@/modules/contatos/formatar";
import { ORIGEM_LABEL, STATUS_LABEL } from "@/modules/contatos/labels";
import {
  contarPorStatus,
  listarContatos,
  listarEtiquetas,
} from "@/modules/contatos/queries";
import { StatusBadge } from "./_components/status-badge";

export const metadata = { title: "Contatos" };

type Props = {
  searchParams: Promise<{
    status?: string;
    origem?: string;
    etiqueta?: string;
    busca?: string;
  }>;
};

const campo =
  "min-h-11 rounded-sm border border-border bg-background px-3 text-body-sm text-foreground focus-visible:border-foreground focus-visible:outline-none";

export default async function ContatosPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status = STATUS.includes(sp.status as Status)
    ? (sp.status as Status)
    : undefined;
  const origem = ORIGENS.includes(sp.origem as Origem)
    ? (sp.origem as Origem)
    : undefined;
  const etiqueta = sp.etiqueta?.trim() || undefined;
  const busca = sp.busca?.trim() || undefined;

  const [lista, contagem, etiquetas] = await Promise.all([
    listarContatos({ status, origem, etiqueta, busca }),
    contarPorStatus(),
    listarEtiquetas(),
  ]);
  const total = Object.values(contagem).reduce((a, b) => a + (b ?? 0), 0);

  // Mantém os outros filtros ao trocar de aba
  const hrefStatus = (s?: Status) => {
    const q = new URLSearchParams();
    if (s) q.set("status", s);
    if (origem) q.set("origem", origem);
    if (etiqueta) q.set("etiqueta", etiqueta);
    if (busca) q.set("busca", busca);
    const qs = q.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

  const abas: { valor?: Status; label: string; total: number }[] = [
    { label: "Todos", total },
    ...STATUS.map((s) => ({
      valor: s,
      label: STATUS_LABEL[s],
      total: contagem[s] ?? 0,
    })),
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-h2 tracking-tight">
          Contatos{" "}
          <span className="italic text-muted-foreground tabular-nums">
            {total}
          </span>
        </h1>
        <Link
          href="/admin/contatos/novo"
          className="press inline-flex min-h-11 items-center rounded-sm bg-foreground px-4 text-label-md font-medium text-background hover:bg-foreground/85"
        >
          Novo contato
        </Link>
      </div>

      <nav
        aria-label="Filtrar por status"
        className="-mx-4 overflow-x-auto px-4"
      >
        <ul className="flex min-w-max gap-1 border-b border-border/60">
          {abas.map((a) => {
            const ativa = a.valor === status;
            return (
              <li key={a.label}>
                <Link
                  href={hrefStatus(a.valor)}
                  aria-current={ativa ? "page" : undefined}
                  className={cn(
                    "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-label-md transition-colors",
                    ativa
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {a.label}
                  <span className="font-mono text-label-xs tabular-nums opacity-70">
                    {a.total}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Filtros por GET: funcionam sem JavaScript e o endereço guarda a busca */}
      <form
        method="get"
        action="/admin"
        className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto_auto]"
      >
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <label className="sr-only" htmlFor="busca">
          Buscar
        </label>
        <input
          id="busca"
          name="busca"
          type="search"
          defaultValue={busca}
          placeholder="Nome, e-mail, empresa ou WhatsApp"
          className={campo}
        />
        <label className="sr-only" htmlFor="origem">
          Origem
        </label>
        <select
          id="origem"
          name="origem"
          defaultValue={origem ?? ""}
          className={campo}
        >
          <option value="">Todas as origens</option>
          {ORIGENS.map((o) => (
            <option key={o} value={o}>
              {ORIGEM_LABEL[o]}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="etiqueta">
          Etiqueta
        </label>
        <select
          id="etiqueta"
          name="etiqueta"
          defaultValue={etiqueta ?? ""}
          className={campo}
        >
          <option value="">Todas as etiquetas</option>
          {etiquetas.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="press min-h-11 rounded-sm border border-border px-4 text-label-md text-muted-foreground hover:border-foreground hover:text-foreground"
        >
          Filtrar
        </button>
      </form>

      {lista.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border px-6 py-16 text-center">
          <p className="text-body-md">
            {total === 0
              ? "Nenhum contato ainda."
              : "Nenhum contato com esses filtros."}
          </p>
          <p className="mt-1 text-body-sm text-muted-foreground">
            {total === 0
              ? "Os pedidos da página de serviços e as mensagens da home aparecem aqui."
              : "Tente outra aba ou limpe a busca."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col">
          {lista.map((c) => (
            <li key={c.id} className="border-b border-border/60 first:border-t">
              <Link
                href={`/admin/contatos/${c.id}`}
                className="grid grid-cols-1 gap-2 px-1 py-4 transition-colors hover:bg-foreground/[0.03] md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_auto] md:items-center md:gap-6 md:px-3"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-body-md font-medium">
                    {c.nome}
                  </span>
                  <span className="truncate text-body-sm text-muted-foreground">
                    {[c.empresa, c.email].filter(Boolean).join(" · ") || "—"}
                  </span>
                </div>
                <span className="font-mono text-label-xs text-muted-foreground">
                  {ORIGEM_LABEL[c.origem]} · {formatarDataCurta(c.criadoEm)}
                </span>
                <span className="flex min-w-0 flex-wrap gap-1.5">
                  {c.etiquetas.slice(0, 4).map((e) => (
                    <span
                      key={e}
                      className="rounded-sm bg-foreground/[0.06] px-2 py-0.5 text-label-xs text-muted-foreground"
                    >
                      {e}
                    </span>
                  ))}
                </span>
                <StatusBadge status={c.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
