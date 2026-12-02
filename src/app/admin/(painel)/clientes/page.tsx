import Link from "next/link";
import { formatarWhatsapp } from "@/modules/contatos/formatar";
import { listarClientes } from "@/modules/projetos/queries";
import { botaoPrimario, botaoSecundario, campo } from "../_components/campos";

export const metadata = { title: "Clientes" };

type Props = { searchParams: Promise<{ busca?: string }> };

export default async function ClientesPage({ searchParams }: Props) {
  const { busca: raw } = await searchParams;
  const busca = raw?.trim() || undefined;
  const lista = await listarClientes(busca);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-h2 tracking-tight">
          Clientes{" "}
          <span className="italic text-muted-foreground tabular-nums">
            {lista.length}
          </span>
        </h1>
        <Link href="/admin/clientes/novo" className={botaoPrimario}>
          Novo cliente
        </Link>
      </div>

      <form method="get" action="/admin/clientes" className="flex gap-3">
        <label htmlFor="busca" className="sr-only">
          Buscar cliente
        </label>
        <input
          id="busca"
          name="busca"
          type="search"
          defaultValue={busca}
          placeholder="Nome, empresa, e-mail ou cidade"
          className={campo}
        />
        <button type="submit" className={botaoSecundario}>
          Buscar
        </button>
      </form>

      {lista.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border px-6 py-16 text-center">
          <p className="text-body-md">
            {busca ? "Nenhum cliente com essa busca." : "Nenhum cliente ainda."}
          </p>
          <p className="mt-1 text-body-sm text-muted-foreground">
            Um contato vira cliente pelo botão “Virar cliente”, ou cadastre
            direto aqui.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col">
          {lista.map(({ cliente: c, projetos, ativos, emManutencao }) => (
            <li key={c.id} className="border-b border-border/60 first:border-t">
              <Link
                href={`/admin/clientes/${c.id}`}
                className="grid grid-cols-1 gap-2 px-1 py-4 transition-colors hover:bg-foreground/[0.03] md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:px-3"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-body-md font-medium">
                    {c.nome}
                  </span>
                  <span className="truncate text-body-sm text-muted-foreground">
                    {[c.empresa, c.cidade].filter(Boolean).join(" · ") || "—"}
                  </span>
                </div>
                <span className="font-mono text-label-xs text-muted-foreground">
                  {c.whatsapp ? formatarWhatsapp(c.whatsapp) : (c.email ?? "—")}
                </span>
                <span className="flex flex-wrap items-center gap-2 font-mono text-label-xs text-muted-foreground tabular-nums">
                  <span>
                    {projetos} {projetos === 1 ? "projeto" : "projetos"}
                    {ativos > 0 ? ` · ${ativos} em andamento` : ""}
                  </span>
                  {emManutencao ? (
                    <span className="rounded-sm border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-emerald-200">
                      Manutenção
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
