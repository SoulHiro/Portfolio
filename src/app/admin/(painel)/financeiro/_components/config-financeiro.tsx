"use client";

import { Settings2 } from "lucide-react";
import { useState } from "react";
import type { ConfigFinanceiro } from "@/db/schema";
import { salvarConfigFinanceiro } from "@/modules/financeiro/actions/cobranca-actions";
import { campo, opcional, rotulo } from "../../_components/campos";
import { FormularioAcao } from "../../_components/formulario-acao";
import { PainelLateral } from "../../_components/painel-lateral";

type Dados = Pick<
  ConfigFinanceiro,
  | "emissorNome"
  | "emissorDocumento"
  | "emissorCidade"
  | "chavePix"
  | "percentualEntrada"
>;

// Quem cobra: aparece no recibo e nas mensagens de cobrança
export function ConfigFinanceiroBotao({ config }: { config: Dados }) {
  const [aberto, setAberto] = useState(false);

  async function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    const r = await salvarConfigFinanceiro({
      emissorNome: v("emissorNome"),
      emissorDocumento: v("emissorDocumento"),
      emissorCidade: v("emissorCidade"),
      chavePix: v("chavePix"),
      percentualEntrada: v("percentualEntrada"),
    });
    if (r.ok) setAberto(false);
    return r;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Configurações de cobrança"
        title="Configurações de cobrança"
        className="press inline-flex size-11 items-center justify-center rounded-sm border border-border/60 text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
      >
        <Settings2 className="size-4" aria-hidden="true" />
      </button>
      <PainelLateral
        aberto={aberto}
        aoMudar={setAberto}
        titulo="Configurações de cobrança"
        descricao="Vão no recibo e nas mensagens do WhatsApp."
        largura="md"
      >
        <FormularioAcao
          acao={salvar}
          textoBotao="Salvar"
          sucesso="Configurações salvas."
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label htmlFor="cf-nome" className={rotulo}>
                Nome no recibo
              </label>
              <input
                id="cf-nome"
                name="emissorNome"
                required
                maxLength={120}
                defaultValue={config.emissorNome}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="cf-doc" className={rotulo}>
                CPF ou CNPJ{" "}
                <span className={opcional}>(opcional, sai no recibo)</span>
              </label>
              <input
                id="cf-doc"
                name="emissorDocumento"
                maxLength={30}
                defaultValue={config.emissorDocumento ?? ""}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="cf-cidade" className={rotulo}>
                Cidade <span className={opcional}>(local do recibo)</span>
              </label>
              <input
                id="cf-cidade"
                name="emissorCidade"
                maxLength={80}
                placeholder="Cidade/UF"
                defaultValue={config.emissorCidade ?? ""}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="cf-pix" className={rotulo}>
                Chave Pix <span className={opcional}>(vai nas mensagens)</span>
              </label>
              <input
                id="cf-pix"
                name="chavePix"
                maxLength={120}
                placeholder="E-mail, telefone ou chave aleatória"
                defaultValue={config.chavePix ?? ""}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="cf-pct" className={rotulo}>
                Entrada padrão (%)
              </label>
              <input
                id="cf-pct"
                name="percentualEntrada"
                type="number"
                min={0}
                max={100}
                required
                defaultValue={config.percentualEntrada}
                className={campo}
              />
              <p className="text-body-sm text-muted-foreground">
                Quando o projeto sai da Proposta, nascem a entrada com este
                percentual e a entrega com o resto.
              </p>
            </div>
          </div>
        </FormularioAcao>
      </PainelLateral>
    </>
  );
}
