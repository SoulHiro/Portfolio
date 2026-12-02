import { MoveLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buscarContato } from "@/modules/contatos/queries";
import { TIPO_LABEL, type TipoProjeto } from "@/modules/projetos/constantes";
import { clienteDoContato } from "@/modules/projetos/queries";
import { linkVoltar } from "../../../_components/campos";
import { FormConverter } from "./_components/form-converter";

export const metadata = { title: "Virar cliente" };

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// O pedido da vitrine guarda os tipos como texto ("Site, Sistema"): o primeiro vira o tipo do projeto
const TIPO_DO_TEXTO: Record<string, TipoProjeto> = {
  site: "site",
  "loja virtual": "loja",
  sistema: "sistema",
  automação: "automacao",
};

export default async function ConverterPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [dados, jaCliente] = await Promise.all([
    buscarContato(id),
    clienteDoContato(id),
  ]);
  if (!dados) notFound();
  if (jaCliente) redirect(`/admin/clientes/${jaCliente.id}`);
  const { contato: c } = dados;

  const primeiroTipo =
    c.detalhes.tipos?.split(",")[0]?.trim().toLowerCase() ?? "";
  const tipo = TIPO_DO_TEXTO[primeiroTipo] ?? "site";
  const whatsapp =
    c.whatsapp?.startsWith("55") && c.whatsapp.length <= 13
      ? c.whatsapp.slice(2)
      : (c.whatsapp ?? "");

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Link href={`/admin/contatos/${c.id}`} className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        {c.nome}
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-h2 tracking-tight">
          Virar <span className="italic text-muted-foreground">cliente.</span>
        </h1>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Cria o cliente e o primeiro projeto, em Proposta. O contato passa para
          “Proposta enviada” e, quando o projeto avançar para Briefing, vira
          “Fechado” sozinho.
        </p>
      </div>
      <FormConverter
        contatoId={c.id}
        cliente={{
          nome: c.nome,
          empresa: c.empresa ?? "",
          email: c.email ?? "",
          whatsapp,
          cidade: "",
          observacoes: "",
        }}
        projeto={{
          nome: `${TIPO_LABEL[tipo]}${c.empresa ? ` · ${c.empresa}` : ""}`,
          tipo,
          moeda: c.detalhes.idioma === "inglês" ? "USD" : "BRL",
          valor: "",
          prazo: "",
          escopo: c.mensagem ?? "",
        }}
        orcamentoPedido={c.detalhes.orcamento}
      />
    </div>
  );
}
