// Dados de exemplo para ver o painel cheio no desenvolvimento.
// Uso: pnpm db:seed (lê o .env.local). Apaga tudo do banco de DEV e recria.
// Nunca roda no banco do site: recusa se o DATABASE_URL apontar para PROD_DB_HOST.
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL ?? "";
const prod = process.env.PROD_DB_HOST ?? "";
if (!url) throw new Error("DATABASE_URL vazio.");
if (!prod)
  throw new Error("Defina PROD_DB_HOST no .env.local antes de rodar o seed.");
if (url.includes(prod))
  throw new Error("Recusado: o DATABASE_URL aponta para o banco do site.");

const sql = neon(url);

// Datas relativas a hoje, para os prazos sempre parecerem "vivos"
const dia = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const quando = (n, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

await sql`truncate contatos, clientes restart identity cascade`;

// ─── Contatos ───────────────────────────────────────────────────────────────
const contatos = [
  {
    nome: "Marina Alves",
    email: "marina@exemplo.com",
    whatsapp: "5519900000001",
    empresa: "Clínica Sorriso Leve",
    origem: "servicos",
    status: "novo",
    etiquetas: ["Site", "R$ 1.500 a 3.000", "Normal"],
    mensagem:
      "Quero um site para a clínica com agendamento pelo WhatsApp e página de cada tratamento.",
    detalhes: {
      tipos: "Site",
      orcamento: "R$ 1.500 a 3.000",
      prazo: "Normal",
      idioma: "português",
    },
    dias: -0,
  },
  {
    nome: "John Carter",
    email: "john@example.com",
    whatsapp: "15550000002",
    empresa: "Carter Coffee Co.",
    origem: "servicos",
    status: "novo",
    etiquetas: ["Site", "US$ 1,000 to 2,000", "Urgente"],
    mensagem:
      "We need a landing page for our coffee subscription launch next month.",
    detalhes: {
      tipos: "Site",
      orcamento: "US$ 1,000 to 2,000",
      prazo: "Urgente",
      idioma: "inglês",
    },
    dias: -1,
  },
  {
    nome: "Rafael Souza",
    email: "rafael@exemplo.com",
    whatsapp: null,
    empresa: null,
    origem: "contato",
    status: "respondido",
    etiquetas: ["Parceria"],
    mensagem:
      "Sou designer e queria conversar sobre parceria em projetos de sites.",
    detalhes: { assunto: "Parceria" },
    dias: -3,
  },
  {
    nome: "Dona Cida",
    email: null,
    whatsapp: "5519900000004",
    empresa: "Doces da Cida",
    origem: "prospeccao",
    status: "conversando",
    etiquetas: ["Loja virtual", "Piracicaba", "Quente"],
    mensagem:
      "Vende bolos por encomenda pelo Instagram; perde pedidos no direct. Interessada em loja simples.",
    detalhes: { bairro: "Centro" },
    dias: -5,
  },
  {
    nome: "Paulo Mendes",
    email: "paulo@exemplo.com",
    whatsapp: "5519900000005",
    empresa: "Mendes Contabilidade",
    origem: "indicacao",
    status: "proposta",
    etiquetas: ["Automação"],
    mensagem: "Quer automatizar o envio mensal de guias para 80 clientes.",
    detalhes: {},
    dias: -8,
  },
  {
    nome: "Lucas Ferreira",
    email: "lucas@exemplo.com",
    whatsapp: "5519900000006",
    empresa: "Academia Força Total",
    origem: "instagram",
    status: "perdido",
    etiquetas: ["Site", "Sem orçamento"],
    mensagem: "Achou caro, vai tentar fazer sozinho no Wix.",
    detalhes: {},
    dias: -20,
  },
];

const idsContato = {};
for (const c of contatos) {
  const [row] = await sql`
    insert into contatos (nome, email, whatsapp, empresa, origem, status, etiquetas, mensagem, detalhes, criado_em, atualizado_em)
    values (${c.nome}, ${c.email}, ${c.whatsapp}, ${c.empresa}, ${c.origem}, ${c.status}, ${c.etiquetas},
            ${c.mensagem}, ${JSON.stringify(c.detalhes)}::jsonb, ${quando(c.dias, 9)}, ${quando(c.dias, 9)})
    returning id`;
  idsContato[c.nome] = row.id;
}

await sql`insert into notas (contato_id, tipo, texto, criado_em) values
  (${idsContato["Rafael Souza"]}, 'status', 'Novo → Respondido', ${quando(-2, 11)}),
  (${idsContato["Rafael Souza"]}, 'nota', 'Respondi por e-mail; marcar call na semana que vem.', ${quando(-2, 11)}),
  (${idsContato["Dona Cida"]}, 'nota', 'Mandei o exemplo da loja da padaria. Ela gostou do cardápio por categoria.', ${quando(-4, 15)}),
  (${idsContato["Paulo Mendes"]}, 'status', 'Conversando → Proposta enviada', ${quando(-6, 16)}),
  (${idsContato["Lucas Ferreira"]}, 'status', 'Proposta enviada → Perdido', ${quando(-15, 10)})`;

// ─── Clientes e projetos ────────────────────────────────────────────────────
const clientes = [
  {
    nome: "Gilmar Rocha",
    empresa: "SOS Bom Humor Doutores Palhaços",
    email: "contato@exemplo.org",
    whatsapp: "5554900000010",
    cidade: "Ibirubá",
    observacoes: "Prefere WhatsApp à tarde. Decide junto com a diretoria.",
    projetos: [
      {
        nome: "Site institucional",
        tipo: "site",
        etapa: "manutencao",
        valor: 300000,
        mensalidade: 15000,
        prazo: dia(-10),
        iniciado: dia(-45),
        entregue: dia(-8),
        feitas: 9,
        escopo:
          "Site com home, quem somos, onde atuamos, doação por QR Code e contato.",
        urlProducao: "https://exemplo.org",
        urlNotion: "https://www.notion.so/exemplo",
      },
      {
        nome: "Painel de conteúdo",
        tipo: "sistema",
        etapa: "desenvolvimento",
        valor: 450000,
        mensalidade: null,
        prazo: dia(-3),
        iniciado: dia(-12),
        entregue: null,
        feitas: 4,
        escopo:
          "Painel próprio para a ONG editar galeria, apoiadores e agenda.",
      },
    ],
  },
  {
    nome: "Ana Ribeiro",
    empresa: "Restaurante Sabor da Terra",
    email: "ana@exemplo.com",
    whatsapp: "5519900000011",
    cidade: "Piracicaba",
    observacoes: null,
    projetos: [
      {
        nome: "Site com cardápio",
        tipo: "site",
        etapa: "revisao",
        valor: 180000,
        mensalidade: 15000,
        prazo: dia(4),
        iniciado: dia(-20),
        entregue: null,
        feitas: 7,
        escopo: "Cardápio por categoria, reservas pelo WhatsApp e Google Maps.",
        urlPrevia: "https://sabor-da-terra.vercel.app",
      },
    ],
  },
  {
    nome: "Paulo Mendes",
    empresa: "Mendes Contabilidade",
    email: "paulo@exemplo.com",
    whatsapp: "5519900000005",
    cidade: "Americana",
    observacoes: "Veio por indicação da Ana.",
    contato: "Paulo Mendes",
    projetos: [
      {
        nome: "Automação de guias mensais",
        tipo: "automacao",
        etapa: "proposta",
        valor: 120000,
        mensalidade: 8000,
        prazo: dia(21),
        iniciado: null,
        entregue: null,
        feitas: 0,
        escopo:
          "Gerar e enviar as guias de 80 clientes todo dia 5, com relatório de entrega.",
      },
    ],
  },
  {
    nome: "Sarah Miller",
    empresa: "Miller Studio",
    email: "sarah@example.com",
    whatsapp: "15550000012",
    cidade: "Austin",
    observacoes: "Cliente internacional, fala só inglês.",
    projetos: [
      {
        nome: "Portfolio site",
        tipo: "site",
        etapa: "pausado",
        valor: 90000,
        mensalidade: null,
        moeda: "USD",
        prazo: dia(-30),
        iniciado: dia(-50),
        entregue: null,
        feitas: 3,
        escopo:
          "One-page portfolio with gallery and contact form. Paused waiting for photos.",
      },
      {
        nome: "Online shop",
        tipo: "loja",
        etapa: "cancelado",
        valor: 200000,
        mensalidade: null,
        moeda: "USD",
        prazo: null,
        iniciado: null,
        entregue: null,
        feitas: 0,
        escopo: null,
      },
    ],
  },
];

const CHECKLIST = {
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
};

const TRILHO = [
  "proposta",
  "briefing",
  "design",
  "desenvolvimento",
  "revisao",
  "publicado",
  "manutencao",
];
const LABEL = {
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

for (const c of clientes) {
  const contatoId = c.contato ? idsContato[c.contato] : null;
  const [cli] = await sql`
    insert into clientes (nome, empresa, email, whatsapp, cidade, observacoes, contato_id, criado_em, atualizado_em)
    values (${c.nome}, ${c.empresa}, ${c.email}, ${c.whatsapp}, ${c.cidade}, ${c.observacoes}, ${contatoId},
            ${quando(-60)}, ${quando(-60)})
    returning id`;

  for (const p of c.projetos) {
    const [proj] = await sql`
      insert into projetos (cliente_id, nome, tipo, etapa, valor_centavos, mensalidade_centavos, moeda, prazo,
                            iniciado_em, entregue_em, escopo, url_producao, url_previa, url_notion, criado_em, atualizado_em)
      values (${cli.id}, ${p.nome}, ${p.tipo}, ${p.etapa}, ${p.valor}, ${p.mensalidade}, ${p.moeda ?? "BRL"}, ${p.prazo},
              ${p.iniciado}, ${p.entregue}, ${p.escopo}, ${p.urlProducao ?? null}, ${p.urlPrevia ?? null},
              ${p.urlNotion ?? null}, ${quando(-40)}, ${quando(-1)})
      returning id`;

    const lista = CHECKLIST[p.tipo] ?? [];
    // Três sprints de uma semana: a passada, a atual e a próxima
    const sprintIds = [];
    if (p.etapa !== "cancelado" && p.etapa !== "proposta") {
      for (const [k, desloc] of [-14, -7, 0, 7].slice(1).entries()) {
        const [sp] = await sql`
          insert into projeto_sprints (projeto_id, nome, objetivo, inicio, fim, ordem)
          values (${proj.id}, ${`Sprint ${k + 1}`},
                  ${["Base pronta e conteúdo recebido", "Telas principais funcionando", "Ajustes da revisão e publicação"][k]},
                  ${dia(desloc - 7)}, ${dia(desloc - 1)}, ${k})
          returning id`;
        sprintIds.push(sp.id);
      }
    }
    for (const [i, titulo] of lista.entries()) {
      const feita = i < p.feitas;
      // Depois das feitas: uma em andamento, uma esperando o cliente e o resto a fazer
      const status = feita
        ? "feito"
        : i === p.feitas
          ? "fazendo"
          : i === p.feitas + 1
            ? "esperando"
            : "a_fazer";
      const sprint = sprintIds.length
        ? sprintIds[Math.min(Math.floor((i / lista.length) * 3), 2)]
        : null;
      const fim = sprint
        ? dia(-14 + Math.floor((i / lista.length) * 21) + 3)
        : null;
      await sql`insert into projeto_tarefas (projeto_id, titulo, feita, status, sprint_id, fim, ordem, concluida_em)
                values (${proj.id}, ${titulo}, ${feita}, ${status}, ${sprint}, ${fim}, ${i}, ${feita ? quando(-10 + i) : null})`;
    }

    // Linha do tempo coerente com a etapa atual
    await sql`insert into projeto_eventos (projeto_id, tipo, texto, criado_em)
              values (${proj.id}, 'etapa', 'Projeto criado em Proposta', ${quando(-40)})`;
    const alvo = TRILHO.indexOf(p.etapa);
    const ate = alvo === -1 ? 2 : alvo;
    for (let i = 1; i <= ate; i++) {
      await sql`insert into projeto_eventos (projeto_id, tipo, texto, criado_em)
                values (${proj.id}, 'etapa', ${`${LABEL[TRILHO[i - 1]]} → ${LABEL[TRILHO[i]]}`}, ${quando(-40 + i * 5)})`;
    }
    if (alvo === -1) {
      await sql`insert into projeto_eventos (projeto_id, tipo, texto, criado_em)
                values (${proj.id}, 'etapa', ${`${LABEL[TRILHO[ate]]} → ${LABEL[p.etapa]}`}, ${quando(-12)})`;
    }
    await sql`insert into projeto_eventos (projeto_id, tipo, texto, criado_em)
              values (${proj.id}, 'nota', 'Reunião de alinhamento: cliente aprovou o escopo e mandou os acessos.', ${quando(-30, 14)})`;
  }
}

const [t] =
  await sql`select (select count(*) from contatos) contatos, (select count(*) from clientes) clientes,
  (select count(*) from projetos) projetos, (select count(*) from projeto_tarefas) tarefas`;
console.log("Dados de exemplo criados:", t);
