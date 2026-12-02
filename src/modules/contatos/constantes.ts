// Listas puras (sem Drizzle): podem ser importadas no navegador e no servidor

// De onde o contato veio
export const ORIGENS = [
  "servicos",
  "contato",
  "prospeccao",
  "whatsapp",
  "instagram",
  "indicacao",
  "outro",
] as const;

// O caminho de um contato até virar cliente (ou não)
export const STATUS = [
  "novo",
  "respondido",
  "conversando",
  "proposta",
  "fechado",
  "perdido",
] as const;

export type Origem = (typeof ORIGENS)[number];
export type Status = (typeof STATUS)[number];
