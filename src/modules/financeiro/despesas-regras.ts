// Regras das despesas e do líquido do mês. Funções puras: rodam no servidor, no navegador e nos testes.
import type { Moeda } from "@/modules/projetos/constantes";
import { diasAte, vencimentoDaCompetencia } from "./regras";

export const CATEGORIAS_DESPESA = [
  "ferramentas",
  "hospedagem",
  "impostos",
  "contador",
  "equipamento",
  "cursos",
  "marketing",
  "taxas",
  "outros",
] as const;
export type CategoriaDespesa = (typeof CATEGORIAS_DESPESA)[number];

export const CATEGORIA_DESPESA_LABEL: Record<CategoriaDespesa, string> = {
  ferramentas: "Ferramentas e assinaturas",
  hospedagem: "Hospedagem e domínios",
  impostos: "Impostos (DAS)",
  contador: "Contador",
  equipamento: "Equipamento",
  cursos: "Cursos",
  marketing: "Marketing",
  taxas: "Taxas bancárias",
  outros: "Outros",
};

export const FREQUENCIAS = ["mensal", "anual"] as const;
export type Frequencia = (typeof FREQUENCIAS)[number];

// Antecedência com que a despesa recorrente aparece como "a pagar"
export const DIAS_ANTECEDENCIA_DESPESA = 7;

// "AAAA-MM" de uma data "AAAA-MM-DD"
export function mesDe(data: string): string {
  return data.slice(0, 7);
}

// Primeiro e último dia de um mês "AAAA-MM"
export function limitesDoMes(mes: string): { inicio: string; fim: string } {
  const [ano, m] = mes.split("-").map(Number);
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  return {
    inicio: `${mes}-01`,
    fim: `${mes}-${String(ultimo).padStart(2, "0")}`,
  };
}

// Soma (ou subtrai) meses de "AAAA-MM"
export function somarMeses(mes: string, n: number): string {
  const [ano, m] = mes.split("-").map(Number);
  const total = ano * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

// Os últimos n meses terminando em "ate" (inclusive), do mais antigo para o mais novo
export function ultimosMeses(ate: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => somarMeses(ate, i - n + 1));
}

export function mesValido(v: string | undefined | null): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

export interface Recorrencia {
  frequencia: Frequencia;
  dia: number;
  // Só nas anuais: mês do ano (1 a 12)
  mes: number | null;
  inicio: string;
  fim: string | null;
  pausada: boolean;
}

// Próxima ocorrência da recorrência a partir de hoje (inclusive)
export function proximaOcorrencia(
  hoje: string,
  r: Pick<Recorrencia, "frequencia" | "dia" | "mes">,
): { competencia: string; vencimento: string } {
  const atual = mesDe(hoje);
  if (r.frequencia === "mensal") {
    const v = vencimentoDaCompetencia(atual, r.dia);
    if (v >= hoje) return { competencia: atual, vencimento: v };
    const prox = somarMeses(atual, 1);
    return {
      competencia: prox,
      vencimento: vencimentoDaCompetencia(prox, r.dia),
    };
  }
  const ano = Number(hoje.slice(0, 4));
  const mesAno = String(r.mes ?? 1).padStart(2, "0");
  const esteAno = `${ano}-${mesAno}`;
  const v = vencimentoDaCompetencia(esteAno, r.dia);
  if (v >= hoje) return { competencia: esteAno, vencimento: v };
  const proxAno = `${ano + 1}-${mesAno}`;
  return {
    competencia: proxAno,
    vencimento: vencimentoDaCompetencia(proxAno, r.dia),
  };
}

// Despesa a lançar hoje, se houver: dentro da antecedência, depois do início, antes do fim e sem pausa.
// O índice único (recorrência, competência) garante que rodar duas vezes não duplica.
export function despesaRecorrenteParaGerar(
  hoje: string,
  r: Recorrencia,
): { competencia: string; vencimento: string } | null {
  if (r.pausada) return null;
  const prox = proximaOcorrencia(hoje, r);
  if (diasAte(prox.vencimento, hoje) > DIAS_ANTECEDENCIA_DESPESA) return null;
  if (prox.vencimento < r.inicio) return null;
  if (r.fim && prox.vencimento > r.fim) return null;
  return prox;
}

// Valor em reais de um lançamento: em dólar, vale o que saiu (ou entrou) na conta, informado à parte
export function valorEmReais(
  valorCentavos: number,
  moeda: Moeda,
  valorBrlCentavos: number | null,
): number | null {
  if (moeda === "BRL") return valorCentavos;
  return valorBrlCentavos ?? null;
}

// Imposto estimado: alíquota em centésimos de % (600 = 6,00%) sobre o recebido, arredondado
export function impostoEstimado(
  recebidoCentavos: number,
  aliquotaCentesimos: number | null,
): number | null {
  if (aliquotaCentesimos == null) return null;
  return Math.round((recebidoCentavos * aliquotaCentesimos) / 10_000);
}

export interface EntradaResumo {
  recebido: number;
  // Despesas pagas no mês, sem os impostos (o imposto entra pela linha própria)
  despesas: number;
  // DAS lançado como "referente a este mês"; quando existe, substitui a estimativa
  impostoReal: number | null;
  aliquotaCentesimos: number | null;
}

export interface ResumoMes {
  recebido: number;
  despesas: number;
  imposto: number;
  impostoOrigem: "real" | "estimado" | "sem_aliquota";
  liquido: number;
}

// Líquido do mês = recebido − despesas pagas − imposto do mês (real ou estimado).
// O DAS pago em um mês se refere ao faturamento do mês anterior: por isso ele conta pelo mês de
// referência, e não pela data em que foi pago. Assim o imposto nunca é contado duas vezes.
export function resumoDoMes(e: EntradaResumo): ResumoMes {
  let imposto = 0;
  let impostoOrigem: ResumoMes["impostoOrigem"] = "sem_aliquota";
  if (e.impostoReal != null) {
    imposto = e.impostoReal;
    impostoOrigem = "real";
  } else {
    const est = impostoEstimado(e.recebido, e.aliquotaCentesimos);
    if (est != null) {
      imposto = est;
      impostoOrigem = "estimado";
    }
  }
  return {
    recebido: e.recebido,
    despesas: e.despesas,
    imposto,
    impostoOrigem,
    liquido: e.recebido - e.despesas - imposto,
  };
}

// "6,00%" ⇄ 600
export function aliquotaParaTexto(centesimos: number | null): string {
  if (centesimos == null) return "";
  return (centesimos / 100).toFixed(2).replace(".", ",");
}

export function textoParaAliquota(v: string): number | null {
  const limpo = v.trim().replace("%", "").replace(",", ".");
  if (!limpo) return null;
  const n = Number(limpo);
  if (!Number.isFinite(n) || n < 0 || n > 50) return Number.NaN;
  return Math.round(n * 100);
}
