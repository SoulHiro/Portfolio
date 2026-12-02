"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  criarContato,
  type NovoContatoInput,
} from "@/modules/contatos/actions/contato-actions";
import { ORIGENS, type Origem } from "@/modules/contatos/constantes";
import { ORIGEM_LABEL } from "@/modules/contatos/labels";

const campo =
  "min-h-11 w-full rounded-sm border border-border bg-background px-3 text-body-sm focus-visible:border-foreground focus-visible:outline-none";
const rotulo = "text-label-md";

export function FormNovoContato({ sugestoes }: { sugestoes: string[] }) {
  const [pendente, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const listId = useId();

  function enviar(form: FormData) {
    const etiquetas = String(form.get("etiquetas") ?? "")
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);
    const input: NovoContatoInput = {
      nome: String(form.get("nome") ?? ""),
      empresa: String(form.get("empresa") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      email: String(form.get("email") ?? ""),
      origem: String(form.get("origem")) as Origem,
      etiquetas,
      mensagem: String(form.get("mensagem") ?? ""),
    };
    setErro(null);
    startTransition(async () => {
      // Se der certo, a action leva para a página do contato novo
      const r = await criarContato(input);
      if (r && !r.ok) {
        setErro(r.error);
        toast.error(r.error);
      }
    });
  }

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="nome" className={rotulo}>
          Nome
        </label>
        <input
          id="nome"
          name="nome"
          required
          maxLength={120}
          autoComplete="off"
          className={campo}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="empresa" className={rotulo}>
            Empresa <span className="text-muted-foreground">(opcional)</span>
          </label>
          <input
            id="empresa"
            name="empresa"
            maxLength={120}
            autoComplete="off"
            className={campo}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="origem" className={rotulo}>
            Origem
          </label>
          <select
            id="origem"
            name="origem"
            defaultValue="whatsapp"
            className={campo}
          >
            {ORIGENS.map((o) => (
              <option key={o} value={o}>
                {ORIGEM_LABEL[o]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="whatsapp" className={rotulo}>
            WhatsApp <span className="text-muted-foreground">(opcional)</span>
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            inputMode="tel"
            placeholder="(11) 91234-5678"
            className={campo}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className={rotulo}>
            E-mail <span className="text-muted-foreground">(opcional)</span>
          </label>
          <input id="email" name="email" type="email" className={campo} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="etiquetas" className={rotulo}>
          Etiquetas{" "}
          <span className="text-muted-foreground">(separadas por vírgula)</span>
        </label>
        <input
          id="etiquetas"
          name="etiquetas"
          list={listId}
          placeholder="Site, Restaurante, Piracicaba"
          className={campo}
        />
        <datalist id={listId}>
          {sugestoes.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="mensagem" className={rotulo}>
          Anotação <span className="text-muted-foreground">(opcional)</span>
        </label>
        <textarea
          id="mensagem"
          name="mensagem"
          rows={5}
          maxLength={4000}
          placeholder="O que a pessoa pediu, como chegou até você…"
          className="w-full rounded-sm border border-border bg-background px-3 py-2.5 text-body-sm focus-visible:border-foreground focus-visible:outline-none"
        />
      </div>

      {erro ? (
        <p role="alert" className="text-body-sm text-destructive">
          {erro}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pendente}
        className="press min-h-11 self-start rounded-sm bg-foreground px-5 text-label-md font-medium text-background hover:bg-foreground/85 disabled:opacity-60"
      >
        {pendente ? "Salvando…" : "Salvar contato"}
      </button>
    </form>
  );
}
