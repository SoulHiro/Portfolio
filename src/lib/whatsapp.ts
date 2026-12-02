// Número do WhatsApp Business: só dígitos, com 55 + DDD (ex.: 5519999999999).
// Enquanto estiver vazio, os botões de WhatsApp da página de serviços não aparecem,
// para nunca levar o visitante a um link quebrado.
export const WHATSAPP_NUMBER = "5511914720379";

export function whatsappUrl(message: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
