# Fase 6 — Despesas e líquido do mês

> Objetivo: lançar o que sai (assinaturas, impostos, contador, equipamento) ao lado do que entra
> (cobranças pagas) e ver, mês a mês, quanto sobra de verdade.
> O MCP do painel + Notion passa para a fase 7 (`docs/fase-6-mcp.md` vira `fase-7-mcp.md`).

## O que entra

1. **Despesas** em Financeiro → aba **Despesas**: descrição, valor, data, categoria, situação
   (paga ou a pagar), forma de pagamento, observação e comprovante (link).
2. **Despesas recorrentes** (mensal ou anual): Vercel, domínios, Claude, contador, DAS. Nascem
   sozinhas no dia certo, pelo mesmo cron das mensalidades, como "a pagar". Pausar ou encerrar
   uma recorrência não apaga o que já foi lançado.
3. **Despesa de um projeto** (opcional): domínio, plugin ou serviço comprado para um cliente.
   O projeto passa a mostrar **margem** = recebido − despesas dele.
4. **Imposto estimado:** porcentagem configurável (Simples Nacional) sobre o que foi **recebido**
   no mês. É estimativa para o painel; o valor oficial é o DAS, que você lança como despesa
   quando pagar (aí o painel troca a estimativa pelo valor real daquele mês).
5. **Resumo do mês** (topo do Financeiro):

   | Recebido | − Despesas pagas | − Imposto (real ou estimado) | = **Líquido** |
   | --- | --- | --- | --- |

   Mais: a receber e a pagar até o fim do mês (previsão), e o líquido previsto.
6. **Gráfico de 12 meses:** recebido, despesas e líquido por mês. Clicar num mês filtra tudo.
7. **Por categoria:** quanto foi para cada categoria no mês e no ano.

## Categorias iniciais

Ferramentas e assinaturas · Hospedagem e domínios · Impostos (DAS) · Contador · Equipamento ·
Cursos · Marketing · Taxas bancárias · Outros. Editáveis depois.

## Regras

- Dinheiro em centavos, como nas cobranças. Despesa em dólar guarda o valor em US$ e o valor
  pago em R$ (o que saiu da conta, com IOF), e o resumo usa o valor em R$.
- Recebido em dólar entra no resumo pelo valor em R$ informado ao marcar como paga (campo novo,
  opcional; sem ele, a cobrança aparece à parte como "recebido em US$").
- Regime de caixa: conta no mês em que o dinheiro entrou ou saiu (data de pagamento), não no
  vencimento.
- Nada de apagar despesa paga sem querer: excluir pede confirmação; recorrente só pausa/encerra.
- Mesmo padrão da fase 4: lógica em `src/modules/financeiro/`, testes no Vitest, server actions com
  `requireAdmin()`.

## Tabelas

- `despesas`: id, descricao, categoria_id, valor_centavos, moeda, valor_brl_centavos, data
  (competência), vencimento, pago_em, forma_pagamento, projeto_id?, recorrencia_id?,
  comprovante_url, observacao, criado_em, atualizado_em.
- `despesa_categorias`: id, nome, cor, ordem, ativa.
- `despesa_recorrencias`: id, descricao, categoria_id, valor_centavos, moeda, frequencia
  (mensal | anual), dia, mes (anual), inicio, fim?, pausada, projeto_id?.
- `config_financeiro` ganha `aliquota_imposto` (em centésimos de %, ex.: 600 = 6,00%).
- `cobrancas` ganha `valor_recebido_brl_centavos` (para recebimentos em US$).

## A decidir com você

- **Alíquota do imposto:** sua ME está no Simples? Em qual anexo (III ou V, pelo Fator R)? O
  contador sabe. Até lá, o campo fica em branco e o resumo mostra "imposto não configurado".
- **Pró-labore:** se você tira pró-labore, ele entra como despesa ou fica fora (o líquido seria
  "o que sobra para você")? Sugestão: fora, e o líquido é o que sobra para você.
