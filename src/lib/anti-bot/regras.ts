// Regras puras: servem no navegador, no servidor e nos testes

export const TEMPO_MINIMO_MS = 4000;

// Nome do campo armadilha. Não usar "_trap" ou "honeypot": robôs conhecem
export const CAMPO_ARMADILHA = "company_site";

// Gente escreve palavras. Os robôs de dezembro de 2026 mandavam só 10 números.
// Pede duas palavras com 2+ letras, em qualquer alfabeto ou com acento.
export function pareceTexto(texto: string): boolean {
  return (texto.match(/\p{L}{2,}/gu) ?? []).length >= 2;
}

// O tempo chega já calculado pelo navegador: comparar relógios diferentes
// barraria quem está com a hora do computador errada
export function rapidoDemais(decorridoMs: unknown): boolean {
  return (
    typeof decorridoMs !== "number" ||
    !Number.isFinite(decorridoMs) ||
    decorridoMs < TEMPO_MINIMO_MS
  );
}

// Só aceita envio da própria página. Comparar com o host da requisição
// funciona em produção, no preview da Vercel e no localhost sem lista fixa
export function mesmaOrigem(
  origin: string | null,
  host: string | null,
): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

interface Limite {
  max: number;
  janelaMs: number;
}

export function criarLimitador({ max, janelaMs }: Limite) {
  const registros = new Map<string, { total: number; expiraEm: number }>();

  return function excedeu(chave: string, agora = Date.now()): boolean {
    // Limpa os vencidos para a memória não crescer sem fim
    for (const [k, r] of registros) if (agora > r.expiraEm) registros.delete(k);

    const registro = registros.get(chave);
    if (!registro) {
      registros.set(chave, { total: 1, expiraEm: agora + janelaMs });
      return false;
    }
    if (registro.total >= max) return true;
    registro.total += 1;
    return false;
  };
}
