import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarRecibo } from "@/modules/financeiro/queries";
import {
  descricaoParaCliente,
  FORMA_PAGAMENTO_LABEL,
  valorPorExtenso,
} from "@/modules/financeiro/regras";
import { formatarDinheiro } from "@/modules/projetos/formatar";
import { BotaoImprimir } from "./_components/botao-imprimir";

type Props = { params: Promise<{ token: string }> };

// Recibo que o cliente abre pelo link. Papel claro mesmo no tema escuro: é um documento e vira PDF.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recibo",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TEXTOS = {
  pt: {
    titulo: "Recibo",
    numero: "Nº",
    recebiDe: "Recebi de",
    recebemosDe: "Recebemos de",
    aImportancia: "a importância de",
    referente: "referente a",
    doProjeto: "do projeto",
    pagoEm: "Pagamento recebido em",
    via: "via",
    documento: "CPF",
    documentoEmpresa: "CNPJ",
    imprimir: "Salvar em PDF ou imprimir",
    dica: "Na janela que abrir, escolha “Salvar como PDF”.",
  },
  en: {
    titulo: "Receipt",
    numero: "No.",
    recebiDe: "Received from",
    recebemosDe: "Received from",
    aImportancia: "the amount of",
    referente: "for",
    doProjeto: "for the project",
    pagoEm: "Payment received on",
    via: "by",
    documento: "Tax ID",
    documentoEmpresa: "Company ID (CNPJ)",
    imprimir: "Save as PDF or print",
    dica: "In the dialog, choose “Save as PDF”.",
  },
};

export default async function ReciboPage({ params }: Props) {
  const { token } = await params;
  const r = await buscarRecibo(token);
  if (!r) notFound();

  const en = r.moeda === "USD";
  const t = en ? TEXTOS.en : TEXTOS.pt;
  // Documento com 14 dígitos = CNPJ: quem recebe é a empresa ("Recebemos de")
  const empresa =
    (r.emissor.emissorDocumento ?? "").replace(/\D/g, "").length === 14;
  const valor = formatarDinheiro(r.valorCentavos, r.moeda);
  const dataLonga = new Intl.DateTimeFormat(en ? "en-US" : "pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${r.pagoEm}T12:00:00Z`));
  const pagador = r.clienteEmpresa
    ? `${r.clienteEmpresa} (${r.clienteNome})`
    : r.clienteNome;
  const numero = String(r.numero).padStart(4, "0");
  const forma = r.formaPagamento
    ? FORMA_PAGAMENTO_LABEL[r.formaPagamento][en ? "en" : "pt"]
    : null;

  return (
    <main className="min-h-svh bg-neutral-200 px-4 py-10 text-neutral-900 md:py-16 print:bg-white print:p-0">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-body-sm text-neutral-600">{t.dica}</p>
          <BotaoImprimir texto={t.imprimir} />
        </div>

        <article
          aria-label={`${t.titulo} ${t.numero} ${numero}`}
          className="flex flex-col gap-10 rounded-sm bg-[#fbfaf7] p-8 shadow-sm md:p-12 print:rounded-none print:p-0 print:shadow-none"
        >
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-300 pb-6">
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-h1 tracking-tight">
                {t.titulo}
              </h1>
              <p className="font-mono text-label-md text-neutral-600">
                {t.numero} {numero}
              </p>
            </div>
            <p className="rounded-sm border border-neutral-900 px-4 py-2 font-mono text-h5 tabular-nums">
              {valor}
            </p>
          </header>

          <p className="text-body-lg leading-relaxed text-pretty">
            {empresa ? t.recebemosDe : t.recebiDe}{" "}
            <strong className="font-semibold">{pagador}</strong>
            {r.clienteCidade ? `, ${r.clienteCidade},` : ""} {t.aImportancia}{" "}
            <strong className="font-semibold">{valor}</strong> (
            {valorPorExtenso(r.valorCentavos, r.moeda)}), {t.referente}{" "}
            <strong className="font-semibold">
              {descricaoParaCliente(r, en)}
            </strong>{" "}
            {t.doProjeto} “{r.projetoNome}”.
          </p>

          <p className="text-body-md text-neutral-700">
            {t.pagoEm} {dataLonga}
            {forma ? ` ${t.via} ${forma}` : ""}.
          </p>

          <footer className="flex flex-col gap-8 pt-6">
            <p className="text-body-md text-neutral-700">
              {r.emissor.emissorCidade ? `${r.emissor.emissorCidade}, ` : ""}
              {dataLonga}.
            </p>
            <div className="flex w-full max-w-xs flex-col gap-1 border-t border-neutral-900 pt-3">
              <p className="text-body-md font-medium">
                {r.emissor.emissorNome}
              </p>
              {r.emissor.emissorDocumento ? (
                <p className="font-mono text-label-md text-neutral-600">
                  {empresa ? t.documentoEmpresa : t.documento}:{" "}
                  {r.emissor.emissorDocumento}
                </p>
              ) : null}
              <p className="text-label-md text-neutral-600">
                victormts.dev · contato@victormts.dev
              </p>
            </div>
          </footer>
        </article>
      </div>
    </main>
  );
}
