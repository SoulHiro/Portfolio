# Fase 5 — Contratos

> Objetivo: contrato gerado pelo painel, ajustável cliente a cliente, assinado pelo cliente com prova
> forte, travado depois de assinado, e o processo do projeto seguindo o contrato.

## Decisões (02/12/2026)

- **Assinatura por aceite próprio** com código por e-mail (MP 2.200-2, art. 10, § 2º). A API do gov.br
  só é liberada para órgãos públicos.
- **Modelo único** (`docs/contrato-modelo.md`, v2) com trechos condicionais: pessoa física/empresa,
  com/sem mensalidade. Texto em `src/modules/contratos/modelo.ts`; mudou o texto, sobe `MODELO_VERSAO`.
- **Dados do cliente:** você preenche o que tiver; o cliente completa ou corrige os dele (CPF/CNPJ,
  endereço, razão social, representante) na página do contrato. Na assinatura, eles vão para o cadastro.
- **Aditivo** para qualquer pedido ou mudança depois da assinatura: herda as partes, aplica todas as
  cláusulas do contrato original e cria as próprias cobranças (entrada hoje, saldo na aprovação).

## Fluxo

1. Projeto → aba **Contrato** → Criar contrato (nasce com dados do cliente, projeto e sua empresa).
2. Editor (`/admin/contratos/[id]`): campos, texto avançado por cliente, prévia com o que falta.
3. **Enviar**: trava a edição e manda o link por e-mail. "Voltar para rascunho" desativa o link.
4. Cliente (`/contrato/[token]`): completa dados → lê → nome + declaração → código por e-mail → assina.
5. Na assinatura: texto final congelado, SHA-256 do texto, PDF gerado e guardado (com SHA-256 do
   arquivo), cópia por e-mail para os dois com o PDF anexo, cobranças criadas, projeto e cliente
   atualizados com o que foi assinado.

## Página do cliente

- **Prévia no painel:** botão "Ver como o cliente" no contrato abre `/admin/previa/contrato/[id]`, a mesma
  tela do cliente (`src/components/contrato-cliente.tsx`), sem salvar nem enviar nada e sem registrar
  "aberto pelo cliente". Funciona também em rascunho.
- **Tema claro/escuro só nessa página:** segue o aparelho por padrão; o botão grava a escolha no cookie
  `contrato-tema` (o servidor já manda no tema certo). O escuro troca as cores dentro de `.contrato-tema`
  (`globals.css`). Impressão e PDF são sempre claros. O resto do site continua escuro por padrão.

## O que é registrado

- **Aceite:** nome digitado, e-mail verificado, documento, IP, navegador, idioma, local aproximado pelo IP
  (Vercel), fuso, hora e tela do aparelho, texto da declaração, horário do envio e da confirmação do
  código, id da mensagem do e-mail, tentativas erradas, versão do modelo.
- **Envio:** quem enviou pelo painel, IP e horário (fica no banco; o PDF mostra só o horário).
- **Trilha de auditoria** (`contrato_eventos`): criado, editado, enviado, aberto pelo cliente, dados
  corrigidos (antes/depois), código enviado/errado, assinado, PDF baixado, e-mails.

## Travas

- Gatilho no banco: contrato assinado não muda nem é apagado (só `projeto_id`/`cliente_id` podem virar
  nulos, se o projeto ou o cliente forem apagados). Eventos não podem ser alterados.
- Código: 6 dígitos, só o hash no banco, 10 minutos, 5 tentativas, 1 minuto entre envios, 8 por contrato.
- Dados do cliente mudaram depois de pedir o código → o código morre (o texto assinado é o que ele viu).

## Processo do projeto (contrato 2.5 a 3.7)

- **Revisão:** barra na etapa Revisão com rodadas (2 incluídas), "Cliente pediu ajustes", "Ajustes
  entregues", "Cliente aprovou". Fim da 2ª rodada = aprovado. 5 dias úteis sem resposta = aviso diário
  "aprovação por silêncio".
- **Saldo** vence em 3 dias úteis da aprovação (não mais na publicação).
- **Publicado** fica bloqueado enquanto entrada ou saldo não estiverem pagos.
- **Escopo** do projeto: um item por linha (vira a lista da cláusula 1.1).

## Em desenvolvimento local

Sem `RESEND_API_KEY` no `.env.local`, o código de assinatura aparece no log do servidor (só com
`NODE_ENV=development`). Em produção, o e-mail é obrigatório.
