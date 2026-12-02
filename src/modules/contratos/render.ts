// Monta o texto final do contrato: condicionais, campos e blocos para a tela e o PDF.
// Puro (sem banco): roda no servidor e no navegador, e é testável.
import {
  dividirEntradaEntrega,
  valorPorExtenso,
} from "@/modules/financeiro/regras";
import type { Moeda } from "@/modules/projetos/constantes";
import { formatarDinheiro } from "@/modules/projetos/formatar";
import { formatarDocumento } from "./documentos";

// Campos-fonte que o painel edita (o resto é calculado a partir deles)
export interface CampoContrato {
  chave: string;
  rotulo: string;
  grupo:
    | "contratante"
    | "contratada"
    | "projeto"
    | "valores"
    | "mensalidade"
    | "aditivo";
  // O cliente pode preencher ou corrigir pela página do contrato
  cliente?: boolean;
  tipo?:
    | "texto"
    | "area"
    | "numero"
    | "dinheiro"
    | "email"
    | "pessoa"
    | "moeda";
  placeholder?: string;
}

export const CAMPOS: CampoContrato[] = [
  {
    chave: "tipoPessoa",
    rotulo: "Contratante é",
    grupo: "contratante",
    tipo: "pessoa",
  },
  {
    chave: "contratanteNome",
    rotulo: "Nome (pessoa física)",
    grupo: "contratante",
  },
  {
    chave: "contratanteRazaoSocial",
    rotulo: "Razão social",
    grupo: "contratante",
    cliente: true,
  },
  {
    chave: "contratanteDocumento",
    rotulo: "CPF ou CNPJ",
    grupo: "contratante",
    cliente: true,
  },
  {
    chave: "contratanteEndereco",
    rotulo: "Endereço completo",
    grupo: "contratante",
    cliente: true,
    placeholder: "Rua, número, complemento, bairro, cidade/UF, CEP",
  },
  {
    chave: "contratanteRepresentante",
    rotulo: "Representante (quem assina pela empresa)",
    grupo: "contratante",
    cliente: true,
  },
  {
    chave: "contratanteRepresentanteCpf",
    rotulo: "CPF do representante",
    grupo: "contratante",
    cliente: true,
  },
  {
    chave: "contratanteEmail",
    rotulo: "E-mail (recebe o código de assinatura)",
    grupo: "contratante",
    tipo: "email",
  },
  { chave: "contratanteWhatsapp", rotulo: "WhatsApp", grupo: "contratante" },
  {
    chave: "contratadaRazaoSocial",
    rotulo: "Razão social",
    grupo: "contratada",
  },
  { chave: "contratadaCnpj", rotulo: "CNPJ", grupo: "contratada" },
  {
    chave: "contratadaEndereco",
    rotulo: "Endereço da sede",
    grupo: "contratada",
  },
  {
    chave: "contratadaRepresentante",
    rotulo: "Representante",
    grupo: "contratada",
  },
  {
    chave: "contratadaEmail",
    rotulo: "E-mail",
    grupo: "contratada",
    tipo: "email",
  },
  { chave: "contratadaWhatsapp", rotulo: "WhatsApp", grupo: "contratada" },
  { chave: "contratadaChavePix", rotulo: "Chave Pix", grupo: "contratada" },
  {
    chave: "contratadaCidade",
    rotulo: "Cidade (local do contrato)",
    grupo: "contratada",
  },
  { chave: "projetoNome", rotulo: "Nome do projeto", grupo: "projeto" },
  {
    chave: "projetoTipo",
    rotulo: "Tipo",
    grupo: "projeto",
    placeholder: "site, landing page, sistema…",
  },
  {
    chave: "escopo",
    rotulo: "Escopo (um item por linha)",
    grupo: "projeto",
    tipo: "area",
    placeholder:
      "Página inicial\nPágina Sobre\nFormulário de contato com envio por e-mail\nSEO básico",
  },
  {
    chave: "prazoDias",
    rotulo: "Prazo da apresentação (dias úteis)",
    grupo: "projeto",
    tipo: "numero",
  },
  { chave: "moeda", rotulo: "Moeda", grupo: "valores", tipo: "moeda" },
  {
    chave: "valorCentavos",
    rotulo: "Valor total",
    grupo: "valores",
    tipo: "dinheiro",
  },
  {
    chave: "entradaPct",
    rotulo: "Entrada (%)",
    grupo: "valores",
    tipo: "numero",
  },
  {
    chave: "mensalidadeCentavos",
    rotulo: "Mensalidade (vazio = sem manutenção)",
    grupo: "mensalidade",
    tipo: "dinheiro",
  },
  {
    chave: "mensalidadeDia",
    rotulo: "Dia de vencimento",
    grupo: "mensalidade",
    tipo: "numero",
  },
  {
    chave: "mensalidadeAlteracoes",
    rotulo: "Pequenas alterações por mês",
    grupo: "mensalidade",
    tipo: "numero",
  },
  {
    chave: "aditivoItens",
    rotulo: "Itens do aditivo (um por linha)",
    grupo: "aditivo",
    tipo: "area",
  },
  {
    chave: "aditivoDescricao",
    rotulo: "Observação do aditivo",
    grupo: "aditivo",
    tipo: "area",
  },
];

// Texto exato da declaração que o cliente marca ao assinar (vai para o registro do aceite)
export const CONSENTIMENTO =
  "Li todo o contrato acima, confiro que os meus dados estão corretos e concordo com todas as cláusulas. Reconheço esta assinatura eletrônica, confirmada por código enviado ao meu e-mail, como válida para todos os efeitos.";

export const CAMPOS_DO_CLIENTE = new Set(
  CAMPOS.filter((c) => c.cliente).map((c) => c.chave),
);

export type DadosContrato = Record<string, string>;

export interface Contexto {
  numero: number;
  ano: number;
  numeroPai?: number | null;
  anoPai?: number | null;
  aditivoNumero?: number | null;
  // Data do contrato ("AAAA-MM-DD"): a da assinatura, ou hoje na prévia
  data: string;
}

export function numeroContrato(numero: number, ano: number): string {
  return `${ano}/${String(numero).padStart(4, "0")}`;
}

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function dataPorExtenso(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

// Valores digitados não podem virar marcação: tira ** e {{ }} e o # do começo de linha
function limpar(v: string): string {
  return v.replace(/\*\*|\{\{|\}\}|\[\[|\]\]/g, "").trim();
}

function linhasParaLista(v: string): string {
  return v
    .split(/\r?\n/)
    .map((l) => limpar(l).replace(/^[-*#\s]+/, ""))
    .filter(Boolean)
    .map((l) => `- ${l}`)
    .join("\n");
}

function centavos(v: string | undefined): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

export function ehPj(d: DadosContrato): boolean {
  return d.tipoPessoa === "pj";
}

export function temMensalidade(d: DadosContrato): boolean {
  return centavos(d.mensalidadeCentavos) !== null;
}

// Campo {{token}} → valor. Campo vazio fica de fora (aparece como "a preencher").
export function montarVariaveis(
  d: DadosContrato,
  ctx: Contexto,
): Record<string, string> {
  const v: Record<string, string> = {};
  const por = (token: string, valor: string | null | undefined) => {
    const limpo = valor ? limpar(valor) : "";
    if (limpo) v[token] = limpo;
  };
  const moeda: Moeda = d.moeda === "USD" ? "USD" : "BRL";

  por("contrato.numero", numeroContrato(ctx.numero, ctx.ano));
  if (ctx.numeroPai && ctx.anoPai)
    por("contrato_pai.numero", numeroContrato(ctx.numeroPai, ctx.anoPai));
  if (ctx.aditivoNumero) por("aditivo.numero", String(ctx.aditivoNumero));
  por("contrato.data_extenso", dataPorExtenso(ctx.data));
  por("contrato.cidade", d.contratadaCidade);

  por("contratante.nome", d.contratanteNome);
  por("contratante.razao_social", d.contratanteRazaoSocial);
  por(
    "contratante.documento",
    d.contratanteDocumento ? formatarDocumento(d.contratanteDocumento) : "",
  );
  por("contratante.endereco", d.contratanteEndereco);
  por("contratante.representante", d.contratanteRepresentante);
  por(
    "contratante.representante_cpf",
    d.contratanteRepresentanteCpf
      ? formatarDocumento(d.contratanteRepresentanteCpf)
      : "",
  );
  por("contratante.email", d.contratanteEmail);
  por("contratante.whatsapp", d.contratanteWhatsapp);

  por("contratada.razao_social", d.contratadaRazaoSocial);
  por(
    "contratada.cnpj",
    d.contratadaCnpj ? formatarDocumento(d.contratadaCnpj) : "",
  );
  por("contratada.endereco", d.contratadaEndereco);
  por("contratada.representante", d.contratadaRepresentante);
  por("contratada.email", d.contratadaEmail);
  por("contratada.whatsapp", d.contratadaWhatsapp);
  por("contratada.chave_pix", d.contratadaChavePix);

  por("projeto.nome", d.projetoNome);
  por("projeto.tipo", d.projetoTipo);
  if (d.escopo && linhasParaLista(d.escopo))
    v["projeto.escopo_itens"] = linhasParaLista(d.escopo);
  if (d.aditivoItens && linhasParaLista(d.aditivoItens))
    v["aditivo.itens"] = linhasParaLista(d.aditivoItens);
  por("aditivo.descricao", d.aditivoDescricao);
  if (Number(d.prazoDias) > 0)
    por("projeto.prazo_dias", String(Math.round(Number(d.prazoDias))));

  const total = centavos(d.valorCentavos);
  if (total) {
    const pct = Math.min(
      100,
      Math.max(0, Math.round(Number(d.entradaPct ?? 50))),
    );
    const { entrada, entrega } = dividirEntradaEntrega(total, pct);
    por("valor.total", formatarDinheiro(total, moeda));
    por("valor.total_extenso", valorPorExtenso(total, moeda));
    por("valor.entrada_pct", String(pct));
    por("valor.entrada", formatarDinheiro(entrada, moeda));
    por("valor.saldo_pct", String(100 - pct));
    por("valor.saldo", formatarDinheiro(entrega, moeda));
  }

  const mensal = centavos(d.mensalidadeCentavos);
  if (mensal) {
    por("mensalidade.valor", formatarDinheiro(mensal, moeda));
    por("mensalidade.valor_extenso", valorPorExtenso(mensal, moeda));
    por("mensalidade.dia", d.mensalidadeDia);
    por("mensalidade.alteracoes", d.mensalidadeAlteracoes || "2");
  }
  return v;
}

// Qual campo-fonte preenche cada {{token}} (para dizer o que falta e quem preenche)
export const TOKEN_CAMPO: Record<string, string> = {
  "contrato.cidade": "contratadaCidade",
  "contratante.nome": "contratanteNome",
  "contratante.razao_social": "contratanteRazaoSocial",
  "contratante.documento": "contratanteDocumento",
  "contratante.endereco": "contratanteEndereco",
  "contratante.representante": "contratanteRepresentante",
  "contratante.representante_cpf": "contratanteRepresentanteCpf",
  "contratante.email": "contratanteEmail",
  "contratante.whatsapp": "contratanteWhatsapp",
  "contratada.razao_social": "contratadaRazaoSocial",
  "contratada.cnpj": "contratadaCnpj",
  "contratada.endereco": "contratadaEndereco",
  "contratada.representante": "contratadaRepresentante",
  "contratada.email": "contratadaEmail",
  "contratada.whatsapp": "contratadaWhatsapp",
  "contratada.chave_pix": "contratadaChavePix",
  "projeto.nome": "projetoNome",
  "projeto.tipo": "projetoTipo",
  "projeto.escopo_itens": "escopo",
  "projeto.prazo_dias": "prazoDias",
  "aditivo.itens": "aditivoItens",
  "valor.total": "valorCentavos",
  "mensalidade.dia": "mensalidadeDia",
};

// [[se pj]] … [[fim]], [[se pf]], [[se mensalidade]], [[se sem mensalidade]]
export function resolverCondicionais(texto: string, d: DadosContrato): string {
  const flags: Record<string, boolean> = {
    pj: ehPj(d),
    pf: !ehPj(d),
    mensalidade: temMensalidade(d),
    "sem mensalidade": !temMensalidade(d),
    observacao: Boolean(d.aditivoDescricao?.trim()),
  };
  return texto.replace(
    /\[\[se ([a-z ]+)\]\]\s*\n?([\s\S]*?)\[\[fim\]\]\s*\n?/g,
    (_, flag: string, corpo: string) => (flags[flag.trim()] ? corpo : ""),
  );
}

export interface Preenchido {
  texto: string;
  // Tokens sem valor (ficam como {{token}} no texto)
  faltando: string[];
}

export function preencher(
  texto: string,
  d: DadosContrato,
  ctx: Contexto,
): Preenchido {
  const vars = montarVariaveis(d, ctx);
  const faltando = new Set<string>();
  const final = resolverCondicionais(texto, d).replace(
    /\{\{\s*([a-z_.]+)\s*\}\}/g,
    (orig, token: string) => {
      const valor = vars[token];
      if (valor === undefined) {
        faltando.add(token);
        return orig;
      }
      return valor;
    },
  );
  return {
    texto: final.replace(/\n{3,}/g, "\n\n").trim(),
    faltando: [...faltando],
  };
}

// Campos-fonte que faltam, separados entre os seus e os que o cliente pode preencher
export function camposFaltando(faltando: string[]): {
  seus: string[];
  doCliente: string[];
} {
  const seus = new Set<string>();
  const doCliente = new Set<string>();
  for (const token of faltando) {
    // Campos calculados apontam para o campo de onde vêm (valor por extenso → valor total)
    const campo =
      TOKEN_CAMPO[token] ??
      (token.startsWith("valor.")
        ? "valorCentavos"
        : token.startsWith("mensalidade.")
          ? "mensalidadeCentavos"
          : token);
    (CAMPOS_DO_CLIENTE.has(campo) ? doCliente : seus).add(campo);
  }
  return { seus: [...seus], doCliente: [...doCliente] };
}

// ─── Blocos para desenhar (tela e PDF) ───────────────────────────────────────

export interface Trecho {
  texto: string;
  negrito: boolean;
  faltando?: boolean;
}

export type Bloco = {
  tipo: "titulo" | "secao" | "paragrafo" | "item";
  trechos: Trecho[];
};

function trechos(linha: string): Trecho[] {
  const saida: Trecho[] = [];
  const partes = linha.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  for (const p of partes) {
    const negrito = p.startsWith("**") && p.endsWith("**");
    const conteudo = negrito ? p.slice(2, -2) : p;
    // Campos sem valor viram trechos marcados
    for (const q of conteudo.split(/(\{\{[a-z_.]+\}\})/g).filter(Boolean)) {
      if (/^\{\{[a-z_.]+\}\}$/.test(q))
        saida.push({ texto: q.slice(2, -2), negrito, faltando: true });
      else saida.push({ texto: q, negrito });
    }
  }
  return saida;
}

export function paraBlocos(texto: string): Bloco[] {
  const blocos: Bloco[] = [];
  let paragrafo: string[] = [];
  const fechar = () => {
    if (paragrafo.length)
      blocos.push({ tipo: "paragrafo", trechos: trechos(paragrafo.join(" ")) });
    paragrafo = [];
  };
  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.trim();
    if (!linha) {
      fechar();
      continue;
    }
    if (linha.startsWith("## ")) {
      fechar();
      blocos.push({ tipo: "titulo", trechos: trechos(linha.slice(3)) });
    } else if (linha.startsWith("### ")) {
      fechar();
      blocos.push({ tipo: "secao", trechos: trechos(linha.slice(4)) });
    } else if (linha.startsWith("- ")) {
      fechar();
      blocos.push({ tipo: "item", trechos: trechos(linha.slice(2)) });
    } else if (/^[a-z]\) /.test(linha)) {
      // Alíneas "a) …" começam linha nova
      fechar();
      paragrafo.push(linha);
    } else paragrafo.push(linha);
  }
  fechar();
  return blocos;
}

// Nome legível de um {{token}} sem valor (campos calculados usam o nome do campo de origem)
export function rotuloToken(token: string): string {
  const campo =
    TOKEN_CAMPO[token] ??
    (token.startsWith("valor.")
      ? "valorCentavos"
      : token.startsWith("mensalidade.")
        ? "mensalidadeCentavos"
        : null);
  return (campo && CAMPOS.find((c) => c.chave === campo)?.rotulo) || token;
}
