const dataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export function formatarData(d: Date): string {
  return dataHora.format(d).replace(",", " às");
}

// 5511914720379 → +55 (11) 91472-0379
export function formatarWhatsapp(n: string | null): string {
  if (!n) return "—";
  const m = n.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `+55 (${m[1]}) ${m[2]}-${m[3]}` : `+${n}`;
}

const diaHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

// Versão curta para a lista: 02/12 01:05
export function formatarDataCurta(d: Date): string {
  return diaHora.format(d).replace(",", "");
}
