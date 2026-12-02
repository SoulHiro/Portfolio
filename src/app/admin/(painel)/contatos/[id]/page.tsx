import { IconBrandWhatsapp } from "@tabler/icons-react";
import { Mail, MoveLeft, UserCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatarData, formatarWhatsapp } from "@/modules/contatos/formatar";
import { detalheLabel, ORIGEM_LABEL } from "@/modules/contatos/labels";
import { buscarContato, listarEtiquetas } from "@/modules/contatos/queries";
import { clienteDoContato } from "@/modules/projetos/queries";
import { StatusBadge } from "../../_components/status-badge";
import { EditorEtiquetas } from "./_components/editor-etiquetas";
import { ExcluirContato } from "./_components/excluir-contato";
import { FormNota } from "./_components/form-nota";
import { MudarStatus } from "./_components/mudar-status";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const dados = UUID.test(id) ? await buscarContato(id) : null;
  return { title: dados?.contato.nome ?? "Contato" };
}

const botaoContato =
  "press inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-label-md text-muted-foreground hover:border-foreground hover:text-foreground";

export default async function ContatoPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [dados, sugestoes, cliente] = await Promise.all([
    buscarContato(id),
    listarEtiquetas(),
    clienteDoContato(id),
  ]);
  if (!dados) notFound();
  const { contato: c, linhaDoTempo } = dados;
  const detalhes = Object.entries(c.detalhes);

  return (
    <div className="flex flex-col gap-10">
      <Link
        href="/admin"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-label-md text-muted-foreground transition-colors hover:text-foreground"
      >
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Contatos
      </Link>

      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={c.status} />
          <span className="font-mono text-label-xs text-muted-foreground">
            {ORIGEM_LABEL[c.origem]} · chegou em {formatarData(c.criadoEm)}
          </span>
        </div>
        <h1 className="font-display text-h2 tracking-tight text-balance">
          {c.nome}
          {c.empresa ? (
            <span className="italic text-muted-foreground"> · {c.empresa}</span>
          ) : null}
        </h1>
        <div className="flex flex-wrap gap-3">
          {c.whatsapp ? (
            <a
              href={`https://wa.me/${c.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={botaoContato}
            >
              <IconBrandWhatsapp className="size-4" aria-hidden="true" />
              {formatarWhatsapp(c.whatsapp)}
            </a>
          ) : null}
          {c.email ? (
            <a href={`mailto:${c.email}`} className={botaoContato}>
              <Mail className="size-4" aria-hidden="true" />
              {c.email}
            </a>
          ) : null}
          {/* Fechou negócio: vira cliente com o primeiro projeto; se já virou, leva até ele */}
          {cliente ? (
            <Link
              href={`/admin/clientes/${cliente.id}`}
              className={botaoContato}
            >
              <UserCheck className="size-4" aria-hidden="true" />
              Ver cliente
            </Link>
          ) : c.status !== "perdido" ? (
            <Link
              href={`/admin/contatos/${c.id}/converter`}
              className="press inline-flex min-h-11 items-center gap-2 rounded-sm bg-foreground px-4 text-label-md font-medium text-background hover:bg-foreground/85"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Virar cliente
            </Link>
          ) : null}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div className="flex flex-col gap-10">
          {c.mensagem ? (
            <section aria-labelledby="mensagem" className="flex flex-col gap-3">
              <h2
                id="mensagem"
                className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
              >
                Mensagem
              </h2>
              <p className="whitespace-pre-wrap text-body-md text-pretty">
                {c.mensagem}
              </p>
            </section>
          ) : null}

          <section aria-labelledby="linha" className="flex flex-col gap-4">
            <h2
              id="linha"
              className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
            >
              Linha do tempo
            </h2>
            <FormNota contatoId={c.id} />
            {linhaDoTempo.length === 0 ? (
              <p className="text-body-sm text-muted-foreground">
                Nenhuma nota ainda.
              </p>
            ) : (
              <ol className="flex flex-col">
                {[...linhaDoTempo].reverse().map((n) => (
                  <li
                    key={n.id}
                    className="flex flex-col gap-1 border-b border-border/60 py-4 first:border-t"
                  >
                    <span className="font-mono text-label-xs text-muted-foreground">
                      {formatarData(n.criadoEm)}
                      {n.tipo === "status" ? " · status" : ""}
                    </span>
                    <p
                      className={
                        n.tipo === "status"
                          ? "text-body-sm text-muted-foreground"
                          : "whitespace-pre-wrap text-body-md text-pretty"
                      }
                    >
                      {n.texto}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-8">
          <MudarStatus contatoId={c.id} status={c.status} />
          <EditorEtiquetas
            contatoId={c.id}
            etiquetas={c.etiquetas}
            sugestoes={sugestoes}
          />

          {detalhes.length > 0 ? (
            <section aria-labelledby="detalhes" className="flex flex-col gap-3">
              <h2
                id="detalhes"
                className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
              >
                Detalhes
              </h2>
              <dl className="flex flex-col">
                {detalhes.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between gap-4 border-b border-border/60 py-2 first:border-t"
                  >
                    <dt className="text-body-sm text-muted-foreground">
                      {detalheLabel(k)}
                    </dt>
                    <dd className="text-right text-body-sm">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <ExcluirContato contatoId={c.id} nome={c.nome} />
        </aside>
      </div>
    </div>
  );
}
