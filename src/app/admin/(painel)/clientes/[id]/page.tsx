import { IconBrandWhatsapp } from "@tabler/icons-react";
import { Mail, MoveLeft, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatarData, formatarWhatsapp } from "@/modules/contatos/formatar";
import { ORIGEM_LABEL } from "@/modules/contatos/labels";
import { excluirCliente } from "@/modules/projetos/actions/projeto-actions";
import { TIPO_LABEL } from "@/modules/projetos/constantes";
import { formatarDinheiro, infoPrazo } from "@/modules/projetos/formatar";
import { buscarCliente } from "@/modules/projetos/queries";
import {
  botaoSecundario,
  linkVoltar,
  titulosecao,
} from "../../_components/campos";
import { EtapaBadge, PrazoTexto } from "../../_components/etapa-badge";
import { ExcluirComConfirmacao } from "../../_components/excluir-com-confirmacao";
import {
  FormEditarCliente,
  FormNovoProjeto,
} from "./_components/formularios-cliente";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ novo?: string }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const dados = UUID.test(id) ? await buscarCliente(id) : null;
  return { title: dados?.cliente.nome ?? "Cliente" };
}

export default async function ClientePage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const dados = await buscarCliente(id);
  if (!dados) notFound();
  const { cliente: c, projetos, contatoOrigem } = dados;
  // Sem projeto ainda: o formulário de projeto novo já aparece aberto
  const abrirNovo = (await searchParams).novo === "1" || projetos.length === 0;

  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/clientes" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Clientes
      </Link>

      <header className="flex flex-col gap-4">
        <span className="font-mono text-label-xs text-muted-foreground">
          Cliente desde {formatarData(c.criadoEm)}
          {contatoOrigem ? (
            <>
              {" · veio de "}
              <Link
                href={`/admin/contatos/${contatoOrigem.id}`}
                className="underline decoration-border underline-offset-4 hover:text-foreground"
              >
                {ORIGEM_LABEL[contatoOrigem.origem]}
              </Link>
            </>
          ) : null}
        </span>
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
              className={botaoSecundario}
            >
              <IconBrandWhatsapp className="size-4" aria-hidden="true" />
              {formatarWhatsapp(c.whatsapp)}
            </a>
          ) : null}
          {c.email ? (
            <a href={`mailto:${c.email}`} className={botaoSecundario}>
              <Mail className="size-4" aria-hidden="true" />
              {c.email}
            </a>
          ) : null}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="projetos" className="flex flex-col gap-4">
            <h2 id="projetos" className={titulosecao}>
              Projetos
            </h2>
            {projetos.length > 0 ? (
              <ul className="flex flex-col">
                {projetos.map(({ projeto: p, tarefasFeitas, tarefasTotal }) => (
                  <li
                    key={p.id}
                    className="border-b border-border/60 first:border-t"
                  >
                    <Link
                      href={`/admin/projetos/${p.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-1 py-4 transition-colors hover:bg-foreground/[0.03]"
                    >
                      <div className="flex min-w-0 flex-col">
                        <span className="text-body-md font-medium">
                          {p.nome}
                        </span>
                        <span className="text-body-sm text-muted-foreground">
                          {TIPO_LABEL[p.tipo]} ·{" "}
                          {formatarDinheiro(p.valorCentavos, p.moeda)}
                          {tarefasTotal > 0
                            ? ` · ${tarefasFeitas}/${tarefasTotal}`
                            : ""}
                          {p.prazo &&
                          !["publicado", "manutencao", "cancelado"].includes(
                            p.etapa,
                          ) ? (
                            <>
                              {" · "}
                              <PrazoTexto info={infoPrazo(p.prazo)} />
                            </>
                          ) : null}
                        </span>
                      </div>
                      <EtapaBadge etapa={p.etapa} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}

            <details
              open={abrirNovo}
              className="group rounded-sm border border-border/60 p-5"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-label-md">
                <Plus
                  className="size-4 transition-transform group-open:rotate-45"
                  aria-hidden="true"
                />
                Novo projeto para {c.nome}
              </summary>
              <div className="pt-5">
                <FormNovoProjeto clienteId={c.id} />
              </div>
            </details>
          </section>
        </div>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="dados" className="flex flex-col gap-5">
            <h2 id="dados" className={titulosecao}>
              Dados do cliente
            </h2>
            <FormEditarCliente cliente={c} />
          </section>
          <ExcluirComConfirmacao
            rotuloBotao="Excluir cliente"
            titulo={`Excluir ${c.nome}?`}
            descricao={`O cliente e ${projetos.length === 1 ? "o projeto dele" : `os ${projetos.length} projetos dele`} somem do painel. O contato de origem continua. Não dá para desfazer.`}
            acao={excluirCliente.bind(null, c.id)}
          />
        </div>
      </div>
    </div>
  );
}
