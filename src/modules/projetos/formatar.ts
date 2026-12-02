import type { Moeda } from "./constantes";

const formatadores: Record<Moeda, Intl.NumberFormat> = {
  BRL: new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
};

export function formatarDinheiro(
  centavos: number | null,
  moeda: Moeda,
): string {
  if (centavos == null) return "—";
  return formatadores[moeda].format(centavos / 100);
}

// Centavos → texto para o campo de edição ("1.200,50" no BRL, "1,200.50" no USD vira "1200.50")
export function centavosParaCampo(centavos: number | null): string {
  if (centavos == null) return "";
  const reais = centavos / 100;
  return Number.isInteger(reais)
    ? String(reais)
    : reais.toFixed(2).replace(".", ",");
}

// Aceita "1.200", "1200,50", "1,200.50", "R$ 1.200,00" e devolve centavos (ou null se vazio)
export function textoParaCentavos(texto: string): number | null | "invalido" {
  const limpo = texto.replace(/[^\d.,]/g, "");
  if (!limpo) return null;
  const ultimoSeparador = Math.max(
    limpo.lastIndexOf(","),
    limpo.lastIndexOf("."),
  );
  // Separador decimal só se tiver 1 ou 2 dígitos depois dele; senão é separador de milhar
  const casas = ultimoSeparador >= 0 ? limpo.length - ultimoSeparador - 1 : 0;
  let normal: string;
  if (ultimoSeparador >= 0 && casas > 0 && casas <= 2) {
    normal = `${limpo.slice(0, ultimoSeparador).replace(/[.,]/g, "")}.${limpo.slice(ultimoSeparador + 1)}`;
  } else {
    normal = limpo.replace(/[.,]/g, "");
  }
  const valor = Number(normal);
  if (!Number.isFinite(valor) || valor < 0 || valor > 10_000_000)
    return "invalido";
  return Math.round(valor * 100);
}

// Data "AAAA-MM-DD" de hoje no fuso de São Paulo
export function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}

export function formatarDia(iso: string | null): string {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export interface InfoPrazo {
  texto: string;
  dias: number;
  tom: "atrasado" | "perto" | "ok";
}

// "atrasado 2 dias", "vence hoje", "faltam 5 dias"
export function infoPrazo(
  prazo: string | null,
  hoje = hojeSP(),
): InfoPrazo | null {
  if (!prazo) return null;
  const dias = Math.round((Date.parse(prazo) - Date.parse(hoje)) / 86_400_000);
  if (dias < 0) {
    const n = -dias;
    return {
      texto: `atrasado ${n} ${n === 1 ? "dia" : "dias"}`,
      dias,
      tom: "atrasado",
    };
  }
  if (dias === 0) return { texto: "vence hoje", dias, tom: "perto" };
  return {
    texto: `${dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`}`,
    dias,
    tom: dias <= 7 ? "perto" : "ok",
  };
}
