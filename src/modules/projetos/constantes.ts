// Listas puras (sem Drizzle): podem ir para o navegador e para o servidor

export const ETAPAS = [
  "proposta",
  "briefing",
  "design",
  "desenvolvimento",
  "revisao",
  "publicado",
  "manutencao",
  "pausado",
  "cancelado",
] as const;

// O caminho normal, na ordem: é o que aparece no trilho do projeto
export const TRILHO = [
  "proposta",
  "briefing",
  "design",
  "desenvolvimento",
  "revisao",
  "publicado",
  "manutencao",
] as const;

export const EM_ANDAMENTO = [
  "proposta",
  "briefing",
  "design",
  "desenvolvimento",
  "revisao",
] as const;
export const NO_AR = ["publicado", "manutencao"] as const;

export const TIPOS_PROJETO = [
  "site",
  "loja",
  "sistema",
  "automacao",
  "outro",
] as const;
export const MOEDAS = ["BRL", "USD"] as const;

export type Etapa = (typeof ETAPAS)[number];
export type TipoProjeto = (typeof TIPOS_PROJETO)[number];
export type Moeda = (typeof MOEDAS)[number];

export const ETAPA_LABEL: Record<Etapa, string> = {
  proposta: "Proposta",
  briefing: "Briefing",
  design: "Design",
  desenvolvimento: "Desenvolvimento",
  revisao: "Revisão",
  publicado: "Publicado",
  manutencao: "Manutenção",
  pausado: "Pausado",
  cancelado: "Cancelado",
};

export const TIPO_LABEL: Record<TipoProjeto, string> = {
  site: "Site",
  loja: "Loja virtual",
  sistema: "Sistema",
  automacao: "Automação",
  outro: "Outro",
};

// Entregas típicas de cada tipo: a checklist do projeto já nasce com elas
export const CHECKLIST_PADRAO: Record<TipoProjeto, string[]> = {
  site: [
    "Receber textos, fotos e logo",
    "Aprovar o layout",
    "Configurar domínio e DNS",
    "E-mail profissional no domínio",
    "Formulário de contato testado",
    "SEO básico (títulos, descrição, sitemap)",
    "Google Search Console e Analytics",
    "Teste no celular",
    "Treinar o cliente para editar",
  ],
  loja: [
    "Receber catálogo, fotos e preços",
    "Aprovar o layout",
    "Configurar pagamento",
    "Configurar frete",
    "Configurar domínio e DNS",
    "Compra de teste do início ao fim",
    "Políticas de troca e privacidade",
    "Teste no celular",
    "Treinar o cliente para cadastrar produtos",
  ],
  sistema: [
    "Levantar requisitos e fluxos",
    "Aprovar o protótipo",
    "Modelar o banco de dados",
    "Login e permissões",
    "Telas principais",
    "Testes",
    "Publicar e configurar o domínio",
    "Backup e monitoramento",
    "Treinar os usuários",
  ],
  automacao: [
    "Mapear o processo atual",
    "Acessos às ferramentas",
    "Montar a automação",
    "Teste com dados reais",
    "Alertas de falha",
    "Documentar como usar",
  ],
  outro: ["Alinhar o escopo", "Entregar", "Revisão do cliente"],
};
