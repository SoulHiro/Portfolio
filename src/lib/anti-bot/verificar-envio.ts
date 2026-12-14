import "server-only";
import { checkBotId } from "botid/server";
import { criarLimitador, rapidoDemais } from "./regras";

export type Bloqueio = "armadilha" | "fast" | "limit" | "blocked";

// Por instância da função: segura rajadas, mas não é a barreira principal (o BotID é)
const excedeuLimite = criarLimitador({ max: 3, janelaMs: 60 * 60 * 1000 });

function ipDe(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}

async function ehRobo(): Promise<boolean> {
  try {
    const { isBot } = await checkBotId();
    return isBot;
  } catch (err) {
    // BotID fora do ar não pode derrubar o formulário: as outras barreiras continuam
    console.error("[anti-bot] falha no BotID", err);
    return false;
  }
}

interface Envio {
  formulario: "contato" | "servicos";
  headers: Headers;
  armadilha: unknown;
  decorridoMs: unknown;
}

// Barreiras comuns aos formulários públicos, da mais barata para a mais cara.
// Devolve o motivo do bloqueio, ou null se o envio pode seguir.
export async function verificarEnvio({
  formulario,
  headers,
  armadilha,
  decorridoMs,
}: Envio): Promise<Bloqueio | null> {
  let motivo: Bloqueio | null = null;
  if (armadilha) motivo = "armadilha";
  else if (rapidoDemais(decorridoMs)) motivo = "fast";
  else if (excedeuLimite(ipDe(headers))) motivo = "limit";
  else if (await ehRobo()) motivo = "blocked";

  // Sem dados pessoais: só para acompanhar os bloqueios nos logs da Vercel
  if (motivo) console.warn(`[anti-bot] ${formulario} bloqueado: ${motivo}`);
  return motivo;
}
