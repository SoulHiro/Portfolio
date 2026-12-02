"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  assinarContrato,
  enviarCodigo,
  salvarDadosCliente,
} from "@/modules/contratos/actions/assinatura-actions";

const campo =
  "min-h-11 w-full rounded-sm border border-neutral-300 bg-white px-3 text-body-sm text-neutral-900 focus-visible:border-neutral-900 focus-visible:outline-none";
const botao =
  "press inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-neutral-900 px-5 text-label-md font-medium text-white hover:bg-neutral-700 disabled:opacity-50";
const botaoClaro =
  "press inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-neutral-400 px-4 text-label-md text-neutral-800 hover:border-neutral-900 disabled:opacity-50";

export interface CampoCliente {
  chave: string;
  rotulo: string;
  valor: string;
  placeholder?: string;
}

// Prévia do painel: a tela é a mesma do cliente, mas nada é salvo nem enviado
const AVISO_PREVIA = "Prévia: nada foi salvo nem enviado.";

// Dados que o próprio cliente confere ou completa antes de assinar
export function DadosCliente({
  token,
  campos,
  faltando,
  previa = false,
}: {
  token: string;
  campos: CampoCliente[];
  faltando: boolean;
  previa?: boolean;
}) {
  const [pendente, startTransition] = useTransition();
  const [aberto, setAberto] = useState(faltando);

  function salvar(form: FormData) {
    const dados = Object.fromEntries(
      campos.map((c) => [c.chave, String(form.get(c.chave) ?? "")]),
    );
    if (previa) {
      toast.info(AVISO_PREVIA);
      setAberto(false);
      return;
    }
    startTransition(async () => {
      const r = await salvarDadosCliente(token, dados);
      if (r.ok) {
        toast.success(
          "Dados salvos. O contrato abaixo já mostra os dados novos.",
        );
        setAberto(false);
      } else toast.error(r.error);
    });
  }

  if (!aberto)
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={`${botaoClaro} self-start`}
      >
        Corrigir os meus dados
      </button>
    );

  return (
    <form
      action={salvar}
      className="flex flex-col gap-4 rounded-sm border border-neutral-300 bg-white p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-body-md font-semibold">
          Seus dados para o contrato
        </h2>
        <p className="text-body-sm text-neutral-600">
          {faltando
            ? "Complete os dados abaixo. Eles entram no contrato e são usados só para ele e para a nota fiscal."
            : "Confira e corrija se precisar. Eles entram no contrato e são usados só para ele e para a nota fiscal."}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {campos.map((c) => (
          <div
            key={c.chave}
            className={`flex flex-col gap-1.5 ${c.chave === "contratanteEndereco" ? "sm:col-span-2" : ""}`}
          >
            <label htmlFor={`cl-${c.chave}`} className="text-label-md">
              {c.rotulo}
            </label>
            <input
              id={`cl-${c.chave}`}
              name={c.chave}
              required
              defaultValue={c.valor}
              placeholder={c.placeholder}
              autoComplete={
                c.chave === "contratanteEndereco" ? "street-address" : "off"
              }
              className={campo}
            />
          </div>
        ))}
      </div>
      <button
        type="submit"
        disabled={pendente}
        className={`${botao} self-start`}
      >
        {pendente ? "Salvando…" : "Salvar dados"}
      </button>
    </form>
  );
}

// Assinatura: nome, declaração, código por e-mail e assinar
export function Assinar({
  token,
  nomeSugerido,
  emailMascarado,
  consentimento,
  bloqueado,
  previa = false,
}: {
  token: string;
  nomeSugerido: string;
  emailMascarado: string;
  consentimento: string;
  bloqueado: boolean;
  previa?: boolean;
}) {
  const [pendente, startTransition] = useTransition();
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [aceito, setAceito] = useState(false);
  const [nome, setNome] = useState(nomeSugerido);
  const [codigo, setCodigo] = useState("");

  function pedirCodigo() {
    if (previa) {
      setCodigoEnviado(true);
      toast.info(`${AVISO_PREVIA} O cliente receberia o código por e-mail.`);
      return;
    }
    startTransition(async () => {
      const r = await enviarCodigo(token);
      if (r.ok) {
        setCodigoEnviado(true);
        toast.success(r.aviso ?? "Código enviado.");
      } else toast.error(r.error);
    });
  }

  function assinar() {
    if (previa) {
      toast.info(AVISO_PREVIA);
      return;
    }
    startTransition(async () => {
      const r = await assinarContrato(token, {
        codigo,
        nome,
        aceito: aceito as true,
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
        horaNavegador: new Date().toString().slice(0, 80),
        tela: `${window.screen.width}x${window.screen.height}`,
      });
      if (r.ok)
        toast.success(
          "Contrato assinado. A cópia em PDF foi para o seu e-mail.",
        );
      else toast.error(r.error);
    });
  }

  return (
    <section
      aria-labelledby="titulo-assinar"
      className="flex flex-col gap-5 rounded-sm border-2 border-neutral-900 bg-white p-6 print:hidden"
    >
      <h2 id="titulo-assinar" className="font-display text-h4 tracking-tight">
        Assinar
      </h2>
      {bloqueado ? (
        <p className="text-body-sm text-amber-800">
          Complete os seus dados acima para liberar a assinatura.
        </p>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="assinar-nome" className="text-label-md">
          Seu nome completo
        </label>
        <input
          id="assinar-nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoComplete="name"
          className={campo}
        />
      </div>
      <label
        htmlFor="assinar-aceito"
        className="flex cursor-pointer items-start gap-3"
      >
        <input
          id="assinar-aceito"
          type="checkbox"
          checked={aceito}
          onChange={(e) => setAceito(e.target.checked)}
          className="mt-1 size-4 shrink-0 accent-neutral-900"
        />
        <span className="text-body-sm">{consentimento}</span>
      </label>

      {!codigoEnviado ? (
        <button
          type="button"
          onClick={pedirCodigo}
          disabled={
            pendente ||
            (bloqueado && !previa) ||
            !aceito ||
            nome.trim().length < 3
          }
          className={`${botao} self-start`}
        >
          {pendente ? "Enviando…" : `Enviar código para ${emailMascarado}`}
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="assinar-codigo" className="text-label-md">
              Código de 6 números enviado para {emailMascarado}
            </label>
            <input
              id="assinar-codigo"
              value={codigo}
              onChange={(e) =>
                setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              className={`${campo} max-w-48 font-mono text-h5 tracking-[0.4em]`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={assinar}
              disabled={pendente || codigo.length !== 6 || !aceito}
              className={botao}
            >
              {pendente ? "Assinando…" : "Assinar contrato"}
            </button>
            <button
              type="button"
              onClick={pedirCodigo}
              disabled={pendente}
              className={botaoClaro}
            >
              Mandar outro código
            </button>
          </div>
        </div>
      )}
      <p className="text-label-md text-neutral-500">
        Ao assinar, ficam registrados data, hora, IP, navegador e um código que
        identifica o texto exato deste contrato. Você recebe a cópia em PDF por
        e-mail.
      </p>
    </section>
  );
}
