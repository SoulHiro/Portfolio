import { Download, Eye, MoveLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContratoTexto } from "@/components/contrato-texto";
import { cn } from "@/lib/utils";
import { formatarData } from "@/modules/contatos/formatar";
import {
  CAMPOS,
  camposFaltando,
  numeroContrato,
  paraBlocos,
} from "@/modules/contratos/render";
import {
  baseUrl,
  buscarContrato,
  textoAtual,
} from "@/modules/contratos/servico";
import {
  botaoSecundario,
  linkVoltar,
  titulosecao,
} from "../../_components/campos";
import { AcoesEnviado, EditorContrato } from "./_components/editor-contrato";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata = { title: "Contrato" };

const STATUS = {
  rascunho: { texto: "Rascunho", tom: "border-border text-muted-foreground" },
  enviado: {
    texto: "Enviado · esperando assinatura",
    tom: "border-amber-200/40 text-amber-200",
  },
  assinado: {
    texto: "Assinado",
    tom: "border-emerald-300/40 text-emerald-300",
  },
  cancelado: { texto: "Cancelado", tom: "border-border text-muted-foreground" },
} as const;

const EVENTO: Record<string, string> = {
  criado: "Criado",
  editado: "Editado",
  texto_restaurado: "Texto do modelo restaurado",
  enviado: "Enviado para assinatura",
  link_enviado_email: "Link enviado por e-mail",
  falha_email_link: "Falha ao enviar o link por e-mail",
  voltou_para_rascunho: "Voltou para rascunho (link antigo desativado)",
  cancelado: "Cancelado",
  visualizado: "Aberto pelo cliente",
  dados_do_cliente: "Cliente preencheu ou corrigiu dados",
  codigo_enviado: "Código de assinatura enviado",
  codigo_errado: "Código digitado errado",
  assinado: "Assinado",
  falha_pdf: "Falha ao gerar o PDF",
  falha_pos_assinatura: "Falha ao criar cobranças após a assinatura",
  copia_enviada: "Cópia assinada enviada por e-mail",
  falha_email_copia: "Falha ao enviar a cópia assinada",
  pdf_baixado: "PDF baixado",
};

export default async function ContratoPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const r = await buscarContrato(id);
  if (!r) notFound();
  const { contrato: c, eventos } = r;
  const atual = await textoAtual(c);
  const numero = numeroContrato(atual.ctx.numero, atual.ctx.ano);
  const url = `${baseUrl()}/contrato/${c.token}`;
  const { seus, doCliente } = camposFaltando(atual.faltando);
  const rotulo = (k: string) => CAMPOS.find((x) => x.chave === k)?.rotulo ?? k;
  const blocos =
    c.status === "assinado" && c.textoAssinado
      ? paraBlocos(c.textoAssinado)
      : atual.blocos;
  const a = c.aceite;

  return (
    <div className="flex flex-col gap-8">
      <Link
        href={
          c.projetoId
            ? `/admin/projetos/${c.projetoId}?aba=contrato`
            : "/admin/projetos"
        }
        className={linkVoltar}
      >
        <MoveLeft className="size-3.5" aria-hidden="true" />
        {c.dados.projetoNome || "Projeto"}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-h2 tracking-tight">
            {c.tipo === "aditivo"
              ? `Aditivo nº ${atual.ctx.aditivoNumero} (${numero})`
              : `Contrato nº ${numero}`}
          </h1>
          <p className="text-body-sm text-muted-foreground">
            {c.dados.contratanteRazaoSocial || c.dados.contratanteNome} · modelo{" "}
            {c.modeloVersao}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.status !== "cancelado" ? (
            <Link
              href={`/admin/previa/contrato/${c.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={botaoSecundario}
            >
              <Eye className="size-4" aria-hidden="true" />
              Ver como o cliente
            </Link>
          ) : null}
          <span
            className={cn(
              "rounded-sm border px-3 py-1.5 text-label-md",
              STATUS[c.status].tom,
            )}
          >
            {STATUS[c.status].texto}
          </span>
        </div>
      </header>

      {c.status === "rascunho" ? (
        <>
          {seus.length || doCliente.length ? (
            <div className="flex flex-col gap-1 rounded-sm border border-amber-200/30 bg-amber-200/5 px-4 py-3 text-body-sm">
              {seus.length ? (
                <p className="text-amber-100">
                  Você precisa preencher: {seus.map(rotulo).join(", ")}.
                </p>
              ) : null}
              {doCliente.length ? (
                <p className="text-muted-foreground">
                  O cliente vai preencher na página do contrato:{" "}
                  {doCliente.map(rotulo).join(", ")}.
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* A chave recria o formulário quando o contrato muda no servidor (salvar, restaurar o texto) */}
            <EditorContrato
              key={c.atualizadoEm.getTime()}
              id={c.id}
              tipo={c.tipo}
              dados={c.dados}
              texto={c.texto}
            />
            <section aria-label="Prévia" className="flex flex-col gap-3">
              <h2 className={titulosecao}>
                Prévia do texto (atualiza ao salvar)
              </h2>
              <ContratoTexto
                blocos={blocos}
                className="max-h-[80svh] overflow-y-auto rounded-sm border border-border/60 p-6"
              />
            </section>
          </div>
        </>
      ) : null}

      {c.status === "enviado" ? (
        <section aria-label="Envio" className="flex max-w-3xl flex-col gap-4">
          <p className="text-body-sm text-muted-foreground">
            Enviado em {c.enviadoEm ? formatarData(c.enviadoEm) : "—"} para{" "}
            {c.dados.contratanteEmail}.{" "}
            {doCliente.length
              ? `Falta o cliente preencher: ${doCliente.map(rotulo).join(", ")}.`
              : ""}
          </p>
          <AcoesEnviado
            id={c.id}
            url={url}
            whatsapp={c.dados.contratanteWhatsapp || null}
            nome={c.dados.contratanteNome ?? ""}
          />
        </section>
      ) : null}

      {c.status === "assinado" && a ? (
        <section
          aria-label="Assinatura"
          className="flex max-w-3xl flex-col gap-4"
        >
          <div className="flex flex-wrap gap-2">
            <a href={`/contrato/${c.token}/pdf`} className={botaoSecundario}>
              <Download className="size-4" aria-hidden="true" />
              Baixar PDF assinado
            </a>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={botaoSecundario}
            >
              Página de verificação
            </a>
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-sm border border-border/60 p-4 text-body-sm sm:grid-cols-[auto_1fr]">
            {[
              [
                "Assinado por",
                `${a.nome}${a.documento ? ` · ${a.documento}` : ""}`,
              ],
              ["E-mail verificado", a.email],
              ["Em", c.assinadoEm ? formatarData(c.assinadoEm) : "—"],
              ["IP", a.ip],
              [
                "Local aproximado",
                [a.cidadeIp, a.regiaoIp, a.paisIp].filter(Boolean).join(", ") ||
                  null,
              ],
              ["Navegador", a.userAgent],
              ["SHA-256 do texto", c.hashTexto],
              ["SHA-256 do PDF", c.hashPdf],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-mono text-label-xs break-all">{v}</dd>
                </div>
              ))}
          </dl>
          <p className="text-body-sm text-muted-foreground">
            Este contrato está travado: nem o painel nem o banco aceitam
            alteração. Para mudar algo, faça um aditivo na aba Contrato do
            projeto.
          </p>
        </section>
      ) : null}

      {c.status !== "rascunho" ? (
        <section
          aria-label="Texto do contrato"
          className="flex max-w-3xl flex-col gap-3"
        >
          <h2 className={titulosecao}>
            {c.status === "assinado" ? "Texto assinado" : "Texto"}
          </h2>
          <ContratoTexto
            blocos={blocos}
            className="rounded-sm border border-border/60 p-6"
          />
        </section>
      ) : null}

      <section
        aria-label="Histórico do contrato"
        className="flex max-w-3xl flex-col gap-3"
      >
        <h2 className={titulosecao}>Histórico (trilha de auditoria)</h2>
        <ol className="flex flex-col">
          {eventos.map((e) => (
            <li
              key={e.id}
              className="flex flex-col gap-0.5 border-b border-border/60 py-2 text-body-sm first:border-t sm:flex-row sm:justify-between sm:gap-4"
            >
              <span>{EVENTO[e.tipo] ?? e.tipo}</span>
              <span className="font-mono text-label-xs text-muted-foreground">
                {formatarData(e.criadoEm)}
                {e.ip ? ` · ${e.ip}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
