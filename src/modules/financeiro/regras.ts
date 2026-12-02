// Regras do financeiro sem banco nem tela: dá para testar tudo isoladamente.
import type { Moeda } from "@/modules/projetos/constantes";

export const TIPOS_COBRANCA = [
  "entrada",
  "entrega",
  "parcela",
  "mensalidade",
  "avulsa",
] as const;
export type TipoCobranca = (typeof TIPOS_COBRANCA)[number];

export const TIPO_COBRANCA_LABEL: Record<TipoCobranca, string> = {
  entrada: "Entrada",
  entrega: "Entrega",
  parcela: "Parcela",
  mensalidade: "Mensalidade",
  avulsa: "Avulsa",
};

export const FORMAS_PAGAMENTO = [
  "pix",
  "transferencia",
  "dinheiro",
  "cartao",
  "boleto",
  "outro",
] as const;
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export const FORMA_PAGAMENTO_LABEL: Record<
  FormaPagamento,
  { pt: string; en: string }
> = {
  pix: { pt: "Pix", en: "Pix" },
  transferencia: { pt: "Transferência bancária", en: "Bank transfer" },
  dinheiro: { pt: "Dinheiro", en: "Cash" },
  cartao: { pt: "Cartão", en: "Card" },
  boleto: { pt: "Boleto", en: "Bank slip" },
  outro: { pt: "Outro", en: "Other" },
};

const DIA_MS = 86_400_000;

// Dias de "hoje" até "data" (as duas "AAAA-MM-DD"): positivo = ainda vai vencer
export function diasAte(data: string, hoje: string): number {
  return Math.round((Date.parse(data) - Date.parse(hoje)) / DIA_MS);
}

export type MomentoRegua = "lembrete" | "hoje" | "atraso";

// Régua de cobrança: em que dias a cobrança aparece no aviso diário.
// 7 e 1 dia antes, no dia, 1, 7 e 15 dias depois e, daí em diante, a cada 15 dias.
export function momentoRegua(diasParaVencer: number): MomentoRegua | null {
  if (diasParaVencer === 7 || diasParaVencer === 1) return "lembrete";
  if (diasParaVencer === 0) return "hoje";
  const atraso = -diasParaVencer;
  if (atraso === 1 || atraso === 7) return "atraso";
  if (atraso >= 15 && atraso % 15 === 0) return "atraso";
  return null;
}

// A partir de quantos dias de atraso o aviso fala em suspensão (só aviso; nada é tirado do ar)
export const DIAS_SUSPENSAO_POSSIVEL = 15;

export type StatusCobranca =
  | "paga"
  | "cancelada"
  | "atrasada"
  | "a_vencer"
  | "aguardando";

export function statusCobranca(
  c: {
    pagoEm: string | null;
    canceladaEm: Date | null;
    vencimento: string | null;
  },
  hoje: string,
): StatusCobranca {
  if (c.canceladaEm) return "cancelada";
  if (c.pagoEm) return "paga";
  // Sem vencimento: a entrega espera o projeto ir para o ar
  if (!c.vencimento) return "aguardando";
  return c.vencimento < hoje ? "atrasada" : "a_vencer";
}

// Entrada arredondada para o centavo; a entrega fica com o resto (a soma sempre bate)
export function dividirEntradaEntrega(
  totalCentavos: number,
  percentualEntrada: number,
): { entrada: number; entrega: number } {
  const pct = Math.min(100, Math.max(0, percentualEntrada));
  const entrada = Math.round((totalCentavos * pct) / 100);
  return { entrada, entrega: totalCentavos - entrada };
}

function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

// Vencimento da mensalidade de uma competência ("AAAA-MM"). Dia 31 em fevereiro vira o último dia.
export function vencimentoDaCompetencia(
  competencia: string,
  dia: number,
): string {
  const [ano, mes] = competencia.split("-").map(Number);
  const d = Math.min(dia, ultimoDiaDoMes(ano, mes));
  return `${competencia}-${String(d).padStart(2, "0")}`;
}

function competenciaDe(ano: number, mes: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

// Próxima mensalidade que vence a partir de hoje (inclusive)
export function proximaMensalidade(
  hoje: string,
  dia: number,
): { competencia: string; vencimento: string } {
  const [ano, mes] = hoje.split("-").map(Number);
  const esta = competenciaDe(ano, mes);
  const vEsta = vencimentoDaCompetencia(esta, dia);
  if (vEsta >= hoje) return { competencia: esta, vencimento: vEsta };
  const prox =
    mes === 12 ? competenciaDe(ano + 1, 1) : competenciaDe(ano, mes + 1);
  return { competencia: prox, vencimento: vencimentoDaCompetencia(prox, dia) };
}

// Antecedência com que a mensalidade é criada: dá tempo do lembrete de 7 dias
export const DIAS_ANTECEDENCIA_MENSALIDADE = 7;

// Mensalidade a criar hoje, se houver. Só depois da entrega e dentro da antecedência.
export function mensalidadeParaGerar(
  hoje: string,
  dia: number,
  entregueEm: string | null,
): { competencia: string; vencimento: string } | null {
  const prox = proximaMensalidade(hoje, dia);
  if (diasAte(prox.vencimento, hoje) > DIAS_ANTECEDENCIA_MENSALIDADE)
    return null;
  // A primeira mensalidade vence depois da entrega (o mês da entrega já está no valor do projeto)
  if (entregueEm && prox.vencimento <= entregueEm) return null;
  return prox;
}

const MESES_PT = [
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
const MESES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// "2027-03" → "março de 2027" / "March 2027"
export function nomeCompetencia(competencia: string, en = false): string {
  const [ano, mes] = competencia.split("-").map(Number);
  return en ? `${MESES_EN[mes - 1]} ${ano}` : `${MESES_PT[mes - 1]} de ${ano}`;
}

// ─── Valor por extenso ──────────────────────────────────────────────────────

const UNIDADES_PT = [
  "zero",
  "um",
  "dois",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "catorze",
  "quinze",
  "dezesseis",
  "dezessete",
  "dezoito",
  "dezenove",
];
const DEZENAS_PT = [
  "",
  "",
  "vinte",
  "trinta",
  "quarenta",
  "cinquenta",
  "sessenta",
  "setenta",
  "oitenta",
  "noventa",
];
const CENTENAS_PT = [
  "",
  "cento",
  "duzentos",
  "trezentos",
  "quatrocentos",
  "quinhentos",
  "seiscentos",
  "setecentos",
  "oitocentos",
  "novecentos",
];

function ate999Pt(n: number): string {
  if (n === 100) return "cem";
  const partes: string[] = [];
  const c = Math.floor(n / 100);
  const resto = n % 100;
  if (c) partes.push(CENTENAS_PT[c]);
  if (resto) {
    if (resto < 20) partes.push(UNIDADES_PT[resto]);
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      partes.push(u ? `${DEZENAS_PT[d]} e ${UNIDADES_PT[u]}` : DEZENAS_PT[d]);
    }
  }
  return partes.join(" e ");
}

// Inteiro por extenso em português (até 999.999.999)
export function inteiroPorExtensoPt(n: number): string {
  if (n === 0) return "zero";
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor((n % 1_000_000) / 1000);
  const unidades = n % 1000;
  const grupos: string[] = [];
  if (milhoes)
    grupos.push(milhoes === 1 ? "um milhão" : `${ate999Pt(milhoes)} milhões`);
  if (milhares)
    grupos.push(milhares === 1 ? "mil" : `${ate999Pt(milhares)} mil`);
  if (unidades) {
    // "mil e duzentos", "mil e cinquenta", mas "mil duzentos e cinquenta"
    const comE = unidades < 100 || unidades % 100 === 0;
    const texto = ate999Pt(unidades);
    if (grupos.length) grupos.push(comE ? `e ${texto}` : texto);
    else grupos.push(texto);
  }
  return grupos.join(" ");
}

const UNIDADES_EN = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const DEZENAS_EN = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

function ate999En(n: number): string {
  const partes: string[] = [];
  const c = Math.floor(n / 100);
  const resto = n % 100;
  if (c) partes.push(`${UNIDADES_EN[c]} hundred`);
  if (resto) {
    if (resto < 20) partes.push(UNIDADES_EN[resto]);
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      partes.push(u ? `${DEZENAS_EN[d]}-${UNIDADES_EN[u]}` : DEZENAS_EN[d]);
    }
  }
  return partes.join(" ");
}

export function inteiroPorExtensoEn(n: number): string {
  if (n === 0) return "zero";
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor((n % 1_000_000) / 1000);
  const unidades = n % 1000;
  const grupos: string[] = [];
  if (milhoes) grupos.push(`${ate999En(milhoes)} million`);
  if (milhares) grupos.push(`${ate999En(milhares)} thousand`);
  if (unidades) grupos.push(ate999En(unidades));
  return grupos.join(" ");
}

// "mil e duzentos reais e cinquenta centavos" / "one thousand two hundred dollars and fifty cents"
export function valorPorExtenso(centavos: number, moeda: Moeda): string {
  const inteiro = Math.floor(centavos / 100);
  const cents = centavos % 100;

  if (moeda === "USD") {
    const partes: string[] = [];
    if (inteiro)
      partes.push(
        `${inteiroPorExtensoEn(inteiro)} ${inteiro === 1 ? "dollar" : "dollars"}`,
      );
    if (cents)
      partes.push(
        `${inteiroPorExtensoEn(cents)} ${cents === 1 ? "cent" : "cents"}`,
      );
    return partes.length ? partes.join(" and ") : "zero dollars";
  }

  const partes: string[] = [];
  if (inteiro) {
    // "um milhão de reais", "dois milhões de reais": milhão redondo pede "de"
    const redondoMilhao = inteiro >= 1_000_000 && inteiro % 1_000_000 === 0;
    const unidade = inteiro === 1 ? "real" : "reais";
    partes.push(
      `${inteiroPorExtensoPt(inteiro)} ${redondoMilhao ? `de ${unidade}` : unidade}`,
    );
  }
  if (cents)
    partes.push(
      `${inteiroPorExtensoPt(cents)} ${cents === 1 ? "centavo" : "centavos"}`,
    );
  return partes.length ? partes.join(" e ") : "zero reais";
}

// Descrição para o cliente: em inglês, traduz as que o painel gerou sozinho
export function descricaoParaCliente(
  c: { tipo: TipoCobranca; descricao: string; competencia: string | null },
  en: boolean,
): string {
  if (!en) return c.descricao;
  const pct = c.descricao.match(/\((\d{1,3}%)\)/)?.[1];
  if (c.tipo === "mensalidade" && c.competencia)
    return `Monthly maintenance — ${nomeCompetencia(c.competencia, true)}`;
  if (
    c.tipo === "entrada" &&
    /^(Entrada|Pagamento do projeto)/.test(c.descricao)
  )
    return pct ? `Down payment (${pct})` : "Project payment";
  if (
    c.tipo === "entrega" &&
    /^(Entrega|Pagamento na entrega)/.test(c.descricao)
  )
    return pct ? `Final payment (${pct})` : "Payment on delivery";
  return c.descricao;
}

// ─── Dias úteis (segunda a sexta; feriados não entram) ───────────────────────

function diaDaSemana(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay();
}

function somarDias(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Data "AAAA-MM-DD" daqui a n dias úteis
export function somarDiasUteis(iso: string, n: number): string {
  let atual = iso;
  let faltam = n;
  while (faltam > 0) {
    atual = somarDias(atual, 1);
    const dia = diaDaSemana(atual);
    if (dia !== 0 && dia !== 6) faltam--;
  }
  return atual;
}

// Dias úteis entre "de" (exclusive) e "ate" (inclusive)
export function diasUteisEntre(de: string, ate: string): number {
  let n = 0;
  let atual = de;
  while (atual < ate) {
    atual = somarDias(atual, 1);
    const dia = diaDaSemana(atual);
    if (dia !== 0 && dia !== 6) n++;
  }
  return n;
}
