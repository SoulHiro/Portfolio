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

// ─── Regra de transição entre etapas ────────────────────────────────────────
// Só Briefing e Design podem ser puladas (às vezes o cliente não quer).
// Desenvolvimento, Revisão e Publicado nunca: o projeto passa por elas.
export const ETAPAS_OPCIONAIS: readonly Etapa[] = ["briefing", "design"];

type EtapaTrilho = (typeof TRILHO)[number];
const noTrilho = (e: Etapa): e is EtapaTrilho =>
  (TRILHO as readonly string[]).includes(e);

// Para onde o projeto pode ir a partir da etapa atual.
// Avançar: a próxima etapa, ou mais à frente só pulando etapas opcionais.
// Voltar: qualquer etapa anterior (fica registrado na linha do tempo).
// Pausado/cancelado: retoma na etapa em que estava (ultimaAtiva) ou numa anterior.
export function destinosPermitidos(
  atual: Etapa,
  ultimaAtiva: Etapa | null,
): Set<Etapa> {
  const destinos = new Set<Etapa>();

  if (!noTrilho(atual)) {
    const base =
      ultimaAtiva && noTrilho(ultimaAtiva) ? ultimaAtiva : "proposta";
    const limite = TRILHO.indexOf(base);
    for (let i = 0; i <= limite; i++) destinos.add(TRILHO[i]);
    if (atual === "pausado") destinos.add("cancelado");
    return destinos;
  }

  const i = TRILHO.indexOf(atual);
  for (let j = 0; j < i; j++) destinos.add(TRILHO[j]);
  for (let j = i + 1; j < TRILHO.length; j++) {
    destinos.add(TRILHO[j]);
    if (!ETAPAS_OPCIONAIS.includes(TRILHO[j])) break;
  }
  destinos.add("pausado");
  destinos.add("cancelado");
  return destinos;
}

// Etapas opcionais que ficaram para trás num avanço (para registrar "pulou Design")
export function etapasPuladas(de: Etapa, para: Etapa): Etapa[] {
  if (!noTrilho(de) || !noTrilho(para)) return [];
  const a = TRILHO.indexOf(de);
  const b = TRILHO.indexOf(para);
  return b > a + 1 ? [...TRILHO.slice(a + 1, b)] : [];
}

// Por onde o projeto já passou, lido da linha do tempo ("Proposta → Design (pulou Briefing)")
export function etapasVisitadas(
  textosDeEtapa: string[],
  atual: Etapa,
): Etapa[] {
  const porNome = new Map(
    Object.entries(ETAPA_LABEL).map(([e, nome]) => [nome, e as Etapa]),
  );
  const vistas = new Set<Etapa>(["proposta", atual]);
  for (const texto of textosDeEtapa) {
    const destino = texto.split("→")[1]?.split("(")[0]?.trim();
    const etapa = destino ? porNome.get(destino) : undefined;
    if (etapa) vistas.add(etapa);
  }
  return [...vistas];
}
