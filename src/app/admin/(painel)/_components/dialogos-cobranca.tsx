"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import { ArrowUpRight, Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  criarCobranca,
  marcarPaga,
  salvarCobranca,
  salvarNfse,
} from "@/modules/financeiro/actions/cobranca-actions";
import { linkWhatsapp, montarMensagem } from "@/modules/financeiro/mensagens";
import {
  descricaoParaCliente,
  FORMA_PAGAMENTO_LABEL,
  FORMAS_PAGAMENTO,
  type FormaPagamento,
  TIPO_COBRANCA_LABEL,
  TIPOS_COBRANCA,
  type TipoCobranca,
} from "@/modules/financeiro/regras";
import type { Moeda } from "@/modules/projetos/constantes";
import {
  centavosParaCampo,
  formatarDinheiro,
} from "@/modules/projetos/formatar";
import {
  areaTexto,
  botaoPrimario,
  botaoSecundario,
  campo,
  opcional,
  rotulo,
} from "./campos";
import { Modal } from "./painel-lateral";

export interface CobrancaUI {
  id: string;
  tipo: TipoCobranca;
  descricao: string;
  competencia: string | null;
  valorCentavos: number;
  moeda: Moeda;
  vencimento: string | null;
  pagoEm: string | null;
  formaPagamento: FormaPagamento | null;
  observacao: string | null;
  canceladaEm: Date | null;
  reciboNumero: number | null;
  tokenRecibo: string | null;
  nfseNumero: string | null;
  nfseUrl: string | null;
  projetoId: string;
  projetoNome: string;
  clienteId: string;
  clienteNome: string;
  clienteEmpresa: string | null;
  clienteWhatsapp: string | null;
  precisaNota: boolean;
}

// Criar (cobranca = null) ou editar uma cobrança. O tipo só se escolhe ao criar.
export function DialogoCobranca({
  projetoId,
  cobranca,
  aberto,
  aoMudar,
}: {
  projetoId: string;
  cobranca: CobrancaUI | null;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const [pendente, startTransition] = useTransition();
  const [tipo, setTipo] = useState<TipoCobranca>("parcela");

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    startTransition(async () => {
      const dados = {
        descricao: v("descricao"),
        valor: v("valor"),
        vencimento: v("vencimento"),
      };
      const r = cobranca
        ? await salvarCobranca(cobranca.id, dados)
        : await criarCobranca(projetoId, { ...dados, tipo });
      if (r.ok) {
        toast.success(cobranca ? "Cobrança salva." : "Cobrança criada.");
        aoMudar(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo={cobranca ? "Editar cobrança" : "Nova cobrança"}
    >
      <form
        key={cobranca?.id ?? "nova"}
        action={salvar}
        className="flex flex-col gap-5"
      >
        {cobranca ? null : (
          <div className="flex flex-col gap-2">
            <label htmlFor="cb-tipo" className={rotulo}>
              Tipo
            </label>
            <select
              id="cb-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoCobranca)}
              className={campo}
            >
              {TIPOS_COBRANCA.map((t) => (
                <option key={t} value={t}>
                  {TIPO_COBRANCA_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor="cb-descricao" className={rotulo}>
            Descrição
          </label>
          <input
            id="cb-descricao"
            name="descricao"
            required
            maxLength={160}
            placeholder="Ex.: Parcela 2 de 3, Página extra"
            defaultValue={cobranca?.descricao}
            className={campo}
          />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="cb-valor" className={rotulo}>
              Valor
            </label>
            <input
              id="cb-valor"
              name="valor"
              required
              inputMode="decimal"
              placeholder="750,00"
              defaultValue={
                cobranca ? centavosParaCampo(cobranca.valorCentavos) : ""
              }
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cb-vencimento" className={rotulo}>
              Vencimento <span className={opcional}>(vazio = na entrega)</span>
            </label>
            <input
              id="cb-vencimento"
              name="vencimento"
              type="date"
              defaultValue={cobranca?.vencimento ?? ""}
              className={campo}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={pendente}
          className={`${botaoPrimario} self-end`}
        >
          {pendente ? "Salvando…" : cobranca ? "Salvar" : "Criar cobrança"}
        </button>
      </form>
    </Modal>
  );
}

// Link do recibo com as três saídas: copiar, abrir e mandar no WhatsApp
export function AcoesRecibo({
  cobranca,
  base,
}: {
  cobranca: CobrancaUI;
  base: string;
}) {
  if (!cobranca.tokenRecibo) return null;
  const url = `${base}/recibo/${cobranca.tokenRecibo}`;
  const en = cobranca.moeda === "USD";
  const mensagem = montarMensagem("recibo", {
    nomeCliente: cobranca.clienteNome,
    descricao: descricaoParaCliente(cobranca, en),
    valor: formatarDinheiro(cobranca.valorCentavos, cobranca.moeda),
    vencimento: cobranca.vencimento,
    diasParaVencer: null,
    chavePix: null,
    linkRecibo: url,
    en,
  });

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link do recibo copiado.");
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={`recibo-${cobranca.id}`} className="sr-only">
        Link do recibo
      </label>
      <input
        id={`recibo-${cobranca.id}`}
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-11 w-full rounded-sm border border-border bg-foreground/[0.03] px-3 font-mono text-label-xs text-muted-foreground focus-visible:border-foreground focus-visible:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copiar} className={botaoSecundario}>
          <Copy className="size-4" aria-hidden="true" />
          Copiar
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={botaoSecundario}
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          Abrir recibo
        </a>
        {cobranca.clienteWhatsapp ? (
          <a
            href={linkWhatsapp(cobranca.clienteWhatsapp, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className={botaoSecundario}
          >
            <IconBrandWhatsapp className="size-4" aria-hidden="true" />
            Enviar no WhatsApp
          </a>
        ) : null}
      </div>
    </div>
  );
}

// Marcar como paga: depois de salvar, o mesmo modal mostra o recibo pronto para mandar
export function DialogoPagamento({
  cobranca,
  hoje,
  base,
  aberto,
  aoMudar,
}: {
  cobranca: CobrancaUI;
  hoje: string;
  base: string;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const [pendente, startTransition] = useTransition();
  const [token, setToken] = useState<string | null>(null);

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    startTransition(async () => {
      const r = await marcarPaga(cobranca.id, {
        pagoEm: v("pagoEm"),
        formaPagamento: v("formaPagamento") as FormaPagamento,
        observacao: v("observacao"),
        valorRecebidoBrl: v("valorRecebidoBrl"),
      });
      if (r.ok) {
        toast.success("Pagamento registrado. Recibo pronto.");
        setToken(r.tokenRecibo ?? null);
      } else toast.error(r.error);
    });
  }

  const valor = formatarDinheiro(cobranca.valorCentavos, cobranca.moeda);

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => {
        if (!v) setToken(null);
        aoMudar(v);
      }}
      titulo={token ? "Recibo pronto" : "Marcar como paga"}
      descricao={`${cobranca.descricao} · ${cobranca.clienteNome} · ${valor}`}
    >
      {token ? (
        <AcoesRecibo
          cobranca={{ ...cobranca, tokenRecibo: token }}
          base={base}
        />
      ) : (
        <form action={salvar} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="pg-data" className={rotulo}>
                Pago em
              </label>
              <input
                id="pg-data"
                name="pagoEm"
                type="date"
                required
                max={hoje}
                defaultValue={hoje}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="pg-forma" className={rotulo}>
                Forma
              </label>
              <select
                id="pg-forma"
                name="formaPagamento"
                defaultValue="pix"
                className={campo}
              >
                {FORMAS_PAGAMENTO.map((f) => (
                  <option key={f} value={f}>
                    {FORMA_PAGAMENTO_LABEL[f].pt}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {cobranca.moeda === "USD" ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="pg-brl" className={rotulo}>
                Quanto caiu na conta em reais{" "}
                <span className={opcional}>(para o líquido do mês)</span>
              </label>
              <input
                id="pg-brl"
                name="valorRecebidoBrl"
                inputMode="decimal"
                placeholder="Ex.: 5.480,00"
                className={campo}
              />
            </div>
          ) : null}
          <div className="flex flex-col gap-2">
            <label htmlFor="pg-obs" className={rotulo}>
              Observação <span className={opcional}>(só para você)</span>
            </label>
            <textarea
              id="pg-obs"
              name="observacao"
              rows={2}
              maxLength={500}
              placeholder="Ex.: pagou pelo Pix da empresa"
              defaultValue={cobranca.observacao ?? ""}
              className={areaTexto}
            />
          </div>
          <button
            type="submit"
            disabled={pendente}
            className={`${botaoPrimario} self-end`}
          >
            {pendente ? "Salvando…" : "Confirmar pagamento"}
          </button>
        </form>
      )}
    </Modal>
  );
}

export function DialogoNfse({
  cobranca,
  aberto,
  aoMudar,
}: {
  cobranca: CobrancaUI;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const [pendente, startTransition] = useTransition();

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    startTransition(async () => {
      const r = await salvarNfse(cobranca.id, {
        numero: v("numero"),
        url: v("url"),
      });
      if (r.ok) {
        toast.success("Nota registrada.");
        aoMudar(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo="Nota fiscal (NFS-e)"
      descricao="Emita no Emissor Nacional com o seu CNPJ e registre aqui o número e o link do PDF."
    >
      <form action={salvar} className="flex flex-col gap-5">
        <a
          href="https://www.nfse.gov.br/EmissorNacional"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-1 text-label-md underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          Abrir o Emissor Nacional
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
        <div className="flex flex-col gap-2">
          <label htmlFor="nf-numero" className={rotulo}>
            Número da nota
          </label>
          <input
            id="nf-numero"
            name="numero"
            maxLength={40}
            defaultValue={cobranca.nfseNumero ?? ""}
            className={campo}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="nf-url" className={rotulo}>
            Link do PDF <span className={opcional}>(opcional)</span>
          </label>
          <input
            id="nf-url"
            name="url"
            type="url"
            inputMode="url"
            placeholder="https://…"
            defaultValue={cobranca.nfseUrl ?? ""}
            className={campo}
          />
        </div>
        <button
          type="submit"
          disabled={pendente}
          className={`${botaoPrimario} self-end`}
        >
          {pendente ? "Salvando…" : "Salvar nota"}
        </button>
      </form>
    </Modal>
  );
}
