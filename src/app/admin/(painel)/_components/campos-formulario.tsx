import type {
  ClienteInput,
  NovoProjetoInput,
} from "@/modules/projetos/actions/projeto-actions";
import {
  MOEDAS,
  TIPO_LABEL,
  TIPOS_PROJETO,
} from "@/modules/projetos/constantes";
import { areaTexto, campo, opcional, rotulo } from "./campos";

// Campos sem estado próprio: o formulário que os usa lê tudo pelo FormData.
// O prefixo evita ids repetidos quando cliente e projeto estão na mesma tela.

export function CamposCliente({
  padrao,
  prefixo = "c",
}: {
  padrao?: Partial<ClienteInput>;
  prefixo?: string;
}) {
  const id = (n: string) => `${prefixo}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor={id("nome")} className={rotulo}>
          Nome do responsável
        </label>
        <input
          id={id("nome")}
          name={id("nome")}
          required
          maxLength={120}
          defaultValue={padrao?.nome}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("empresa")} className={rotulo}>
          Empresa <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("empresa")}
          name={id("empresa")}
          maxLength={120}
          defaultValue={padrao?.empresa ?? ""}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("cidade")} className={rotulo}>
          Cidade <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("cidade")}
          name={id("cidade")}
          maxLength={80}
          defaultValue={padrao?.cidade ?? ""}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("whatsapp")} className={rotulo}>
          WhatsApp <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("whatsapp")}
          name={id("whatsapp")}
          inputMode="tel"
          placeholder="(11) 91234-5678"
          defaultValue={padrao?.whatsapp ?? ""}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("email")} className={rotulo}>
          E-mail <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("email")}
          name={id("email")}
          type="email"
          defaultValue={padrao?.email ?? ""}
          className={campo}
        />
      </div>
      <details
        className="rounded-sm border border-border/60 p-4 sm:col-span-2"
        open={Boolean(padrao?.documento || padrao?.endereco)}
      >
        <summary className="cursor-pointer text-label-md">
          Dados para contrato{" "}
          <span className={opcional}>
            (opcional: o cliente também pode preencher no link do contrato)
          </span>
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor={id("tipoPessoa")} className={rotulo}>
              Tipo
            </label>
            <select
              id={id("tipoPessoa")}
              name={id("tipoPessoa")}
              defaultValue={padrao?.tipoPessoa ?? "pf"}
              className={campo}
            >
              <option value="pf">Pessoa física</option>
              <option value="pj">Empresa</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={id("documento")} className={rotulo}>
              CPF ou CNPJ
            </label>
            <input
              id={id("documento")}
              name={id("documento")}
              inputMode="numeric"
              maxLength={20}
              defaultValue={padrao?.documento ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor={id("endereco")} className={rotulo}>
              Endereço completo
            </label>
            <input
              id={id("endereco")}
              name={id("endereco")}
              maxLength={300}
              placeholder="Rua, número, complemento, bairro, cidade/UF, CEP"
              defaultValue={padrao?.endereco ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor={id("razaoSocial")} className={rotulo}>
              Razão social <span className={opcional}>(empresa)</span>
            </label>
            <input
              id={id("razaoSocial")}
              name={id("razaoSocial")}
              maxLength={160}
              defaultValue={padrao?.razaoSocial ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={id("representante")} className={rotulo}>
              Representante <span className={opcional}>(quem assina)</span>
            </label>
            <input
              id={id("representante")}
              name={id("representante")}
              maxLength={120}
              defaultValue={padrao?.representante ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={id("representanteCpf")} className={rotulo}>
              CPF do representante
            </label>
            <input
              id={id("representanteCpf")}
              name={id("representanteCpf")}
              inputMode="numeric"
              maxLength={20}
              defaultValue={padrao?.representanteCpf ?? ""}
              className={campo}
            />
          </div>
        </div>
      </details>
      <label
        htmlFor={id("precisaNota")}
        className="flex min-h-11 cursor-pointer items-start gap-3 sm:col-span-2"
      >
        <input
          id={id("precisaNota")}
          name={id("precisaNota")}
          type="checkbox"
          defaultChecked={padrao?.precisaNota ?? false}
          className="mt-1 size-4 accent-foreground"
        />
        <span className="flex flex-col gap-0.5">
          <span className={rotulo}>Precisa de nota fiscal</span>
          <span className="text-body-sm text-muted-foreground">
            Empresa que lança a despesa: o aviso diário lembra de emitir a NFS-e
            depois de cada pagamento.
          </span>
        </span>
      </label>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor={id("observacoes")} className={rotulo}>
          Observações <span className={opcional}>(opcional)</span>
        </label>
        <textarea
          id={id("observacoes")}
          name={id("observacoes")}
          rows={3}
          maxLength={4000}
          placeholder="Como prefere ser atendido, horários, quem decide…"
          defaultValue={padrao?.observacoes ?? ""}
          className={areaTexto}
        />
      </div>
    </div>
  );
}

export function lerCliente(form: FormData, prefixo = "c"): ClienteInput {
  const v = (n: string) => String(form.get(`${prefixo}-${n}`) ?? "");
  return {
    nome: v("nome"),
    empresa: v("empresa"),
    email: v("email"),
    whatsapp: v("whatsapp"),
    cidade: v("cidade"),
    precisaNota: form.get(`${prefixo}-precisaNota`) === "on",
    tipoPessoa: v("tipoPessoa") === "pj" ? "pj" : "pf",
    documento: v("documento"),
    razaoSocial: v("razaoSocial"),
    representante: v("representante"),
    representanteCpf: v("representanteCpf"),
    endereco: v("endereco"),
    observacoes: v("observacoes"),
  };
}

export function CamposNovoProjeto({
  padrao,
  prefixo = "p",
}: {
  padrao?: Partial<NovoProjetoInput>;
  prefixo?: string;
}) {
  const id = (n: string) => `${prefixo}-${n}`;
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor={id("nome")} className={rotulo}>
          Nome do projeto
        </label>
        <input
          id={id("nome")}
          name={id("nome")}
          required
          maxLength={120}
          placeholder="Site institucional"
          defaultValue={padrao?.nome}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("tipo")} className={rotulo}>
          Tipo
        </label>
        <select
          id={id("tipo")}
          name={id("tipo")}
          defaultValue={padrao?.tipo ?? "site"}
          className={campo}
        >
          {TIPOS_PROJETO.map((t) => (
            <option key={t} value={t}>
              {TIPO_LABEL[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("prazo")} className={rotulo}>
          Prazo de entrega <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("prazo")}
          name={id("prazo")}
          type="date"
          defaultValue={padrao?.prazo ?? ""}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("valor")} className={rotulo}>
          Valor <span className={opcional}>(opcional)</span>
        </label>
        <input
          id={id("valor")}
          name={id("valor")}
          inputMode="decimal"
          placeholder="1.200,00"
          defaultValue={padrao?.valor ?? ""}
          className={campo}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={id("moeda")} className={rotulo}>
          Moeda
        </label>
        <select
          id={id("moeda")}
          name={id("moeda")}
          defaultValue={padrao?.moeda ?? "BRL"}
          className={campo}
        >
          {MOEDAS.map((m) => (
            <option key={m} value={m}>
              {m === "BRL" ? "Real (R$)" : "Dólar (US$)"}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor={id("escopo")} className={rotulo}>
          Escopo <span className={opcional}>(opcional)</span>
        </label>
        <textarea
          id={id("escopo")}
          name={id("escopo")}
          rows={4}
          maxLength={8000}
          placeholder="O que foi combinado: páginas, funções, o que fica de fora…"
          defaultValue={padrao?.escopo ?? ""}
          className={areaTexto}
        />
      </div>
    </div>
  );
}

export function lerNovoProjeto(
  form: FormData,
  prefixo = "p",
): NovoProjetoInput {
  const v = (n: string) => String(form.get(`${prefixo}-${n}`) ?? "");
  return {
    nome: v("nome"),
    tipo: v("tipo") as NovoProjetoInput["tipo"],
    moeda: v("moeda") as NovoProjetoInput["moeda"],
    valor: v("valor"),
    prazo: v("prazo"),
    escopo: v("escopo"),
  };
}
