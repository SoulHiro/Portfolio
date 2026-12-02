// Textos prontos para o WhatsApp. Projeto em dólar = cliente de fora: mensagem em inglês.
import { formatarDia } from "@/modules/projetos/formatar";

export type TipoMensagem = "lembrete" | "hoje" | "atraso" | "recibo";

export interface DadosMensagem {
  nomeCliente: string;
  descricao: string;
  valor: string;
  vencimento: string | null;
  diasParaVencer: number | null;
  chavePix: string | null;
  linkRecibo?: string;
  en: boolean;
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

function dataEn(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${m}/${d}/${a}`;
}

// Qual mensagem faz sentido para uma cobrança em aberto, pelo número de dias até vencer
export function tipoMensagemAberta(
  diasParaVencer: number | null,
): TipoMensagem {
  if (diasParaVencer === null || diasParaVencer > 0) return "lembrete";
  return diasParaVencer === 0 ? "hoje" : "atraso";
}

export function montarMensagem(tipo: TipoMensagem, d: DadosMensagem): string {
  const nome = primeiroNome(d.nomeCliente);
  const venc = d.vencimento
    ? d.en
      ? dataEn(d.vencimento)
      : formatarDia(d.vencimento)
    : null;
  const pix = d.chavePix
    ? d.en
      ? `\n\nPix key: ${d.chavePix}`
      : `\n\nChave Pix: ${d.chavePix}`
    : "";

  if (d.en) {
    switch (tipo) {
      case "lembrete":
        return `Hi ${nome}! Just a friendly reminder: ${d.descricao} (${d.valor}) is due ${venc ? `on ${venc}` : "soon"}.${pix}\n\nThank you!`;
      case "hoje":
        return `Hi ${nome}! ${d.descricao} (${d.valor}) is due today.${pix}\n\nIf you've already paid, please disregard this message. Thank you!`;
      case "atraso": {
        const dias = d.diasParaVencer !== null ? -d.diasParaVencer : 0;
        return `Hi ${nome}! ${d.descricao} (${d.valor}) was due on ${venc} (${dias} ${dias === 1 ? "day" : "days"} ago) and I haven't received it yet.${pix}\n\nIf you've already paid, could you send me the receipt? Thank you!`;
      }
      case "recibo":
        return `Hi ${nome}! Payment received: ${d.descricao} (${d.valor}). Thank you! Here is your receipt: ${d.linkRecibo ?? ""}`;
    }
  }

  switch (tipo) {
    case "lembrete":
      return `Oi, ${nome}! Passando para lembrar: ${d.descricao} (${d.valor}) vence ${venc ? `em ${venc}` : "em breve"}.${pix}\n\nObrigado!`;
    case "hoje":
      return `Oi, ${nome}! ${d.descricao} (${d.valor}) vence hoje.${pix}\n\nSe já pagou, pode desconsiderar. Obrigado!`;
    case "atraso": {
      const dias = d.diasParaVencer !== null ? -d.diasParaVencer : 0;
      return `Oi, ${nome}! ${d.descricao} (${d.valor}) venceu em ${venc} (há ${dias} ${dias === 1 ? "dia" : "dias"}) e ainda não encontrei o pagamento.${pix}\n\nSe já pagou, me manda o comprovante, por favor? Obrigado!`;
    }
    case "recibo":
      return `Oi, ${nome}! Recebi o pagamento de ${d.descricao} (${d.valor}). Obrigado! Aqui está o seu recibo: ${d.linkRecibo ?? ""}`;
  }
}

export function linkWhatsapp(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
