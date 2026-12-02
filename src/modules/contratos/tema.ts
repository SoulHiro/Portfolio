// Tema da página do contrato (fora do "use client" para o servidor também conseguir ler)
export type TemaContrato = "sistema" | "claro" | "escuro";
export const COOKIE_TEMA_CONTRATO = "contrato-tema";

export function lerTema(v: string | undefined): TemaContrato {
  return v === "claro" || v === "escuro" ? v : "sistema";
}
