import type { Origem, Status } from "@/modules/contatos/constantes";

// Textos em português dos valores guardados no banco (o painel é só em PT)
export const ORIGEM_LABEL: Record<Origem, string> = {
  servicos: "Página de serviços",
  contato: "Formulário da home",
  prospeccao: "Prospecção",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  indicacao: "Indicação",
  outro: "Outro",
};

export const STATUS_LABEL: Record<Status, string> = {
  novo: "Novo",
  respondido: "Respondido",
  conversando: "Conversando",
  proposta: "Proposta enviada",
  fechado: "Fechado",
  perdido: "Perdido",
};

// Nomes bonitos das chaves de "detalhes" (o banco guarda sem acento)
const DETALHE_LABEL: Record<string, string> = {
  tipos: "Tipos de projeto",
  orcamento: "Orçamento",
  prazo: "Prazo",
  idioma: "Idioma",
  assunto: "Assunto",
};

export function detalheLabel(chave: string): string {
  return DETALHE_LABEL[chave] ?? chave.charAt(0).toUpperCase() + chave.slice(1);
}
