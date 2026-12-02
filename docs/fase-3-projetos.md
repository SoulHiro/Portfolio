# Fase 3 — Clientes e projetos

> Objetivo: depois que um contato fecha, acompanhar o trabalho até a manutenção sem planilha
> nem memória. Saber, em 10 segundos, **o que está em andamento, o que está atrasado e o que
> cada cliente já pagou para fazer**.

## O que entra

1. **Clientes**: quem paga. Um cliente pode ter vários projetos ao longo do tempo
   (site agora, sistema depois, manutenção mensal).
2. **Projetos**: o trabalho em si, com etapa, valor, prazo, links e escopo.
3. **Linha do tempo do projeto**: notas suas e mudanças de etapa registradas sozinhas.
4. **Checklist**: as entregas de cada projeto, marcáveis.
5. **Converter contato em cliente**: um botão na página do contato cria o cliente e o
   primeiro projeto com os dados já preenchidos.
6. **Link para o Notion** e para produção, prévia e repositório em cada projeto.

## O que fica de fora (e por quê)

| Fica de fora | Vai para |
|---|---|
| Cobrança, Pix Automático, quem pagou | Fase 4 (financeiro) |
| Contrato, PDF, assinatura gov.br | Fase 5 (contratos) |
| CPF/CNPJ e endereço do cliente | Fase 5: só são necessários no contrato, e guardar antes é risco de LGPD sem uso |
| Criar a página no Notion pela API | Fase 6 (MCP): por enquanto o projeto guarda o link |
| Área do cliente (o cliente ver o andamento) | Depois, se fizer sentido |

## Etapas de um projeto

```
proposta → briefing → design → desenvolvimento → revisão → publicado → manutenção
                                (pausado e cancelado podem acontecer em qualquer ponto)
```

| Etapa | Quando |
|---|---|
| **Proposta** | Proposta enviada, esperando o sim |
| **Briefing** | Fechou: coletando conteúdo, fotos, acessos |
| **Design** | Identidade e telas |
| **Desenvolvimento** | Programando |
| **Revisão** | Cliente revisando na prévia |
| **Publicado** | No ar, entregue, sem manutenção |
| **Manutenção** | No ar, com mensalidade |
| **Pausado** | Parado esperando o cliente (conteúdo, pagamento...) |
| **Cancelado** | Não vai acontecer |

### Sincronia com o contato de origem

Projeto criado a partir de um contato mantém o status do contato coerente sozinho:

| Projeto vai para | Contato de origem vira |
|---|---|
| Proposta (ao converter) | Proposta enviada |
| Briefing ou qualquer etapa seguinte | Fechado |
| Cancelado ainda na proposta | Perdido |

Cada mudança automática entra na linha do tempo do contato, para ficar claro que foi o sistema.

## Dados

### `clientes`
| Campo | Tipo | Nota |
|---|---|---|
| id | uuid | |
| nome | texto | pessoa responsável |
| empresa | texto? | |
| email | texto? | |
| whatsapp | texto? | só dígitos, com 55 |
| cidade | texto? | ajuda a lembrar e a filtrar (prospecção local) |
| observacoes | texto? | como prefere ser atendido, horários etc. |
| contato_id | uuid? | contato de origem (único) |
| criado_em / atualizado_em | data | |

### `projetos`
| Campo | Tipo | Nota |
|---|---|---|
| id | uuid | |
| cliente_id | uuid | apaga junto com o cliente |
| nome | texto | ex.: "Site institucional" |
| tipo | site, loja, sistema, automação, outro | o mesmo vocabulário da vitrine |
| etapa | enum acima | |
| valor_centavos | inteiro? | evita erro de arredondamento |
| moeda | BRL ou USD | a versão em inglês vende em dólar |
| mensalidade_centavos | inteiro? | manutenção |
| prazo | data? | entrega combinada |
| iniciado_em / entregue_em | data? | preenchidos sozinhos ao entrar em briefing e em publicado/manutenção |
| escopo | texto? | o que foi combinado |
| url_producao, url_previa, url_repositorio, url_notion | texto? | |
| criado_em / atualizado_em | data | |

### `projeto_eventos` (linha do tempo)
`id`, `projeto_id`, `tipo` (nota, etapa), `texto`, `criado_em`.

### `projeto_tarefas` (checklist)
`id`, `projeto_id`, `titulo`, `feita`, `ordem`, `criado_em`, `concluida_em`.

Ao criar o projeto, a checklist já nasce com as entregas típicas do tipo (ex.: site →
"Receber textos e fotos", "Domínio e DNS", "Formulário de contato testado", "Google Search
Console"...). Dá para apagar e adicionar.

## Telas (`/admin`)

Navegação: **Contatos · Projetos · Clientes**.

### `/admin/projetos`
- Abas: **Em andamento** (proposta → revisão), **No ar** (publicado + manutenção),
  **Pausados**, **Cancelados**, **Todos**.
- Cada linha: projeto, cliente, etapa, prazo (com "faltam 3 dias" / "atrasado 2 dias" em
  destaque), progresso da checklist (4/9) e valor.
- Ordem: atrasados primeiro, depois o prazo mais próximo.
- Topo com três números: em andamento, atrasados, mensalidades somadas (o MRR da fase 4 nasce
  aqui).

### `/admin/projetos/[id]`
- Cabeçalho: nome, cliente (link), etapa.
- **Trilho de etapas**: as 7 etapas lado a lado, a atual destacada; clicar numa etapa muda.
- Lateral: valor, mensalidade, prazo, datas de início e entrega, links (produção, prévia,
  repositório, Notion), todos editáveis no mesmo formulário.
- Centro: escopo, checklist e linha do tempo com o campo de nota.
- Excluir com confirmação.

### `/admin/clientes` e `/admin/clientes/[id]`
- Lista com busca, nº de projetos e se tem manutenção ativa.
- Página do cliente: dados editáveis, contato de origem (link), projetos dele e botão
  "Novo projeto".

### Na página do contato
- Botão **"Virar cliente"** → formulário com nome, empresa, e-mail, WhatsApp já preenchidos
  e o primeiro projeto (nome, tipo e valor sugeridos pelo pedido). Se o contato já virou
  cliente, o botão vira **"Ver cliente"**.

## Regras

- Tudo exige `requireAdmin()`; Server Actions validadas com Zod.
- Dinheiro em centavos; exibição com `Intl.NumberFormat` na moeda do projeto.
- Datas exibidas em America/Sao_Paulo.
- Links só `http(s)://`.
- Mudança de etapa = 1 evento na linha do tempo, + sincronia com o contato quando houver.

## Desenvolvimento

- O `.env.local` aponta para a branch **dev** do Neon (cópia do banco do site). O site usa a
  branch **production**. Teste à vontade no local sem sujar o painel de verdade.
- `pnpm db:seed` apaga a branch dev e cria dados de exemplo (contatos em todos os status,
  clientes com projetos em todas as etapas, um atrasado, um em manutenção, um em dólar).
  Ele se recusa a rodar se o `DATABASE_URL` apontar para o endpoint de `PROD_DB_HOST`.
- Migração nova: `pnpm db:generate`, depois `pnpm db:migrate` na dev; para o site, rodar o
  migrate com o `DATABASE_URL` da production (ou aplicar o SQL pelo Neon) antes do deploy.
