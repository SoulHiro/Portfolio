# Fase 6 — MCP do painel + Notion

> Objetivo: o Claude (Claude Code, Claude.ai, celular) lê e escreve os dados do painel com segurança,
> e o projeto ganha a página no Notion criada pela API.

## Decisões (02/12/2026)

- **MCP no site**, em `https://victormts.dev/api/mcp`, com login OAuth do próprio painel (GitHub +
  lista `ADMIN_EMAILS`). Nada de chave fixa colada em configuração.
- **Ler e escrever, sem ações graves.** O que sai para o cliente ou não volta atrás fica só no painel.
- **Notion junto:** criar a página do projeto pela API e guardar o link em `url_notion`.

## Como funciona

1. O cliente MCP (ex.: Claude Code) chama `/api/mcp` sem token → recebe `401` dizendo onde fica o
   servidor de autorização (RFC 9728).
2. Ele abre o navegador em `/api/auth/oauth2/authorize`: você entra com o GitHub (mesma tela do painel)
   e vê uma tela de consentimento "Permitir que <app> acesse o painel?".
3. O Claude recebe um token de acesso de curta duração, preso a este recurso (`aud` = a URL do MCP),
   e um refresh token. Cada chamada ao MCP manda esse token.
4. `/api/mcp` confere assinatura, emissor, audiência, validade e se o usuário ainda é admin. Só então
   a ferramenta roda.

Peças: `@better-auth/mcp` (servidor OAuth + verificação), `@better-auth/cimd` (identidade do cliente
por documento de metadados, recomendado pelo protocolo), plugin `jwt` do Better Auth (chaves de
assinatura) e `@modelcontextprotocol/server` v2 (protocolo MCP sem sessão, roda bem na Vercel).
Todas na mesma versão do `better-auth` instalado (1.7.29).

## Ferramentas

**Leitura**

| Ferramenta | O que devolve |
| --- | --- |
| `resumo_do_dia` | O mesmo do aviso diário: atrasos, vencimentos, prazos, revisões paradas |
| `buscar_contatos` / `ver_contato` | Pedidos/contatos com status, etiquetas e notas |
| `listar_clientes` / `ver_cliente` | Clientes com projetos |
| `listar_projetos` / `ver_projeto` | Projeto com etapa, tarefas, sprints, histórico, cobranças e contratos |
| `listar_cobrancas` | Filtros: abertas, atrasadas, do mês, por projeto |
| `ver_contrato` | Status, texto atual (ou assinado), campos que faltam, trilha |

**Escrita (sem ações graves)**

| Ferramenta | Observação |
| --- | --- |
| Contatos: mudar status, nota, etiquetas, criar | |
| Clientes: criar, atualizar | Mesmas validações (CPF/CNPJ) |
| Projetos: criar, atualizar dados, mudar etapa, anotar no histórico | Mesmas travas (Publicado só com saldo pago) |
| Tarefas e sprints: criar, editar, mover, concluir | |
| Cobranças: criar avulsa, editar em aberto, registrar NFS-e | |
| Contratos: criar rascunho/aditivo, editar dados do rascunho | |
| Notion: criar a página do projeto | |

**Fica só no painel:** enviar contrato (e voltar para rascunho/cancelar), marcar cobrança paga ou desfazer,
cancelar cobrança, aprovar entrega e rodadas de revisão (mexem no vencimento do saldo), gerar link de
acompanhamento, configurações da empresa, e **qualquer exclusão**.

## Regras

- **Mesma regra de negócio do painel:** a lógica sai das server actions para funções de serviço
  (`src/modules/*/servico*.ts`). A action confere a sessão; o MCP confere o token; os dois chamam a
  mesma função. Nada é duplicado.
- **Trilha:** toda escrita pelo MCP vai para `mcp_registros` (ferramenta, argumentos, cliente OAuth,
  horário, resultado) e aparece no painel. No histórico do projeto, a nota diz "via Claude".
- **Admin sempre:** o token só vale se o usuário dele continuar na lista `ADMIN_EMAILS`.
- **Tokens:** acesso curto, refresh rotativo sem janela de reuso (`refreshTokenReuseInterval: 0`).
  Tela no painel para ver os apps autorizados e revogar.
- **Dados pessoais:** CPF/CNPJ e endereço saem mascarados na leitura, a menos que a ferramenta peça o
  dado inteiro de propósito (ex.: conferir um contrato).

## Notion

- Integração interna do Notion (você cria em notion.so/my-integrations e cola o token em
  `NOTION_TOKEN` na Vercel e no `.env.local`; eu não colo segredos).
- A integração precisa ser convidada para a página/banco onde os projetos ficam (`NOTION_PROJETOS_ID`).
- "Criar página no Notion" no projeto (botão no painel e ferramenta no MCP): cria a página com nome,
  cliente, tipo, prazo, valor e link do painel, e grava o link em `url_notion`. Não duplica: se já
  houver link, só abre.

## A conferir na implementação

- Quais versões do protocolo MCP o Claude Code e o Claude.ai aceitam hoje. Se algum ainda usar o
  protocolo de 2025 ou precisar de registro dinâmico (DCR), liberar com o mínimo de escopo e anotar aqui.
- Tabelas novas do OAuth (`oauth_client`, `oauth_access_token`, ...) e `jwks` entram numa migração do
  Drizzle, como as outras.
