import { Download } from "lucide-react";
import { cookies } from "next/headers";
import type { Contrato } from "@/db/schema";
import {
  type Bloco,
  CAMPOS,
  CONSENTIMENTO,
  camposFaltando,
  ehPj,
  numeroContrato,
  paraBlocos,
} from "@/modules/contratos/render";
import { COOKIE_TEMA_CONTRATO, lerTema } from "@/modules/contratos/tema";
import {
  Assinar,
  type CampoCliente,
  DadosCliente,
} from "./contrato-assinatura";
import { AlternarTema } from "./contrato-tema";
import { ContratoTexto } from "./contrato-texto";

export interface TextoAtual {
  faltando: string[];
  blocos: Bloco[];
  ctx: { numero: number; ano: number };
}

function mascarar(email: string) {
  const [u, dom] = email.split("@");
  if (!dom) return email;
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${dom}`;
}

const PLACEHOLDER: Record<string, string> = {
  contratanteEndereco: "Rua, número, complemento, bairro, cidade/UF, CEP",
  contratanteDocumento: "Somente números",
  contratanteRepresentanteCpf: "Somente números",
};

// O que o cliente vê no link do contrato. Com `previa`, é a mesma tela no painel, sem salvar nada.
export async function ContratoCliente({
  c,
  atual,
  previa = false,
}: {
  c: Contrato;
  atual: TextoAtual;
  previa?: boolean;
}) {
  const tema = lerTema((await cookies()).get(COOKIE_TEMA_CONTRATO)?.value);
  const token = c.token;
  const numero = numeroContrato(atual.ctx.numero, atual.ctx.ano);
  const doc = c.tipo === "aditivo" ? "Aditivo" : "Contrato";
  const assinado = c.status === "assinado";
  const blocos =
    assinado && c.textoAssinado ? paraBlocos(c.textoAssinado) : atual.blocos;
  const { doCliente, seus } = camposFaltando(atual.faltando);
  const pj = ehPj(c.dados);

  const chavesCliente = pj
    ? [
        "contratanteRazaoSocial",
        "contratanteDocumento",
        "contratanteEndereco",
        "contratanteRepresentante",
        "contratanteRepresentanteCpf",
      ]
    : ["contratanteDocumento", "contratanteEndereco"];
  const camposCliente: CampoCliente[] = chavesCliente.map((k) => ({
    chave: k,
    rotulo:
      k === "contratanteDocumento"
        ? pj
          ? "CNPJ da empresa"
          : "Seu CPF"
        : (CAMPOS.find((x) => x.chave === k)?.rotulo ?? k),
    valor: c.dados[k] ?? "",
    placeholder: PLACEHOLDER[k],
  }));

  return (
    <main
      data-tema={tema}
      className="contrato-tema min-h-svh bg-neutral-200 px-4 py-10 text-neutral-900 md:py-16 print:bg-white print:p-0"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-label-xs tracking-widest text-neutral-600 uppercase">
              {doc} nº {numero}
            </p>
            <h1 className="font-display text-h2 tracking-tight text-balance">
              {c.dados.projetoNome}
            </h1>
            <p className="text-body-sm text-neutral-600">
              {c.dados.contratadaRazaoSocial} e{" "}
              {c.dados.contratanteRazaoSocial || c.dados.contratanteNome}
            </p>
          </div>
          <AlternarTema inicial={tema} />
        </header>

        {assinado && c.aceite ? (
          <section
            aria-label="Assinatura"
            className="flex flex-col gap-3 rounded-sm border-2 border-emerald-700 bg-white p-5"
          >
            <p className="text-body-md font-semibold text-emerald-800">
              Assinado por {c.aceite.nome} em{" "}
              {new Intl.DateTimeFormat("pt-BR", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "America/Sao_Paulo",
              }).format(c.assinadoEm ?? new Date())}
              .
            </p>
            <p className="text-body-sm text-neutral-700">
              Código de verificação do texto (SHA-256):{" "}
              <span className="font-mono text-label-xs break-all">
                {c.hashTexto}
              </span>
            </p>
            <a
              href={`/contrato/${token}/pdf`}
              className="press inline-flex min-h-11 w-fit items-center gap-2 rounded-sm bg-neutral-900 px-5 text-label-md font-medium text-white hover:bg-neutral-700"
            >
              <Download className="size-4" aria-hidden="true" />
              Baixar o PDF assinado
            </a>
          </section>
        ) : (
          <>
            {seus.length ? (
              <p className="rounded-sm border border-amber-600 bg-amber-50 px-4 py-3 text-body-sm text-amber-900">
                Este contrato ainda está incompleto do nosso lado. Avise a
                CONTRATADA antes de assinar.
              </p>
            ) : null}
            <DadosCliente
              token={token}
              campos={camposCliente}
              faltando={doCliente.length > 0}
              previa={previa}
            />
          </>
        )}

        <article className="rounded-sm bg-(--papel) p-6 shadow-sm md:p-10 print:p-0 print:shadow-none">
          <ContratoTexto
            blocos={blocos}
            tom="documento"
            className="text-neutral-900"
          />
        </article>

        {!assinado ? (
          <Assinar
            token={token}
            nomeSugerido={
              (pj
                ? c.dados.contratanteRepresentante
                : c.dados.contratanteNome) ?? ""
            }
            emailMascarado={mascarar(c.dados.contratanteEmail ?? "")}
            consentimento={CONSENTIMENTO}
            bloqueado={atual.faltando.length > 0}
            previa={previa}
          />
        ) : null}
      </div>
    </main>
  );
}
