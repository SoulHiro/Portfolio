# Fase 4 — Financeiro

> Objetivo: saber, sem planilha, **quanto entra este mês, quem está devendo e o que falta cobrar**,
> e cobrar no momento certo sem depender de memória.

## Decisões (02/12/2026)

- **Controle manual primeiro.** O dinheiro entra no Pix e eu marco como pago no painel.
  Integrar um provedor (Asaas, Efí, Mercado Pago) fica para depois.
- **Projetos: entrada + entrega.** 50% ao fechar e 50% ao publicar, com o percentual editável.
- **Mensalidade:** gerada sozinha todo mês, aviso no e-mail diário e mensagem pronta no WhatsApp.
- **Recibo bem feito:** página com link secreto, que pode ser salva em PDF. Recibo não substitui nota fiscal.
- **NFS-e:** emitida no Emissor Nacional (gov.br) por quem tem CNPJ. O painel só guarda o número e o link
  e lembra de emitir para clientes marcados como "precisa de nota".
- **Suspensão por atraso:** nada automático. Aos 15 dias o aviso diz "suspensão possível" e a decisão é
  minha, depois que o contrato (fase 5) tiver a cláusula.

## O que entra

1. **Cobranças** (`cobrancas`): entrada, entrega, parcela, mensalidade ou avulsa. Cada uma tem valor,
   moeda, vencimento, pagamento (data, forma, observação), recibo e NFS-e.
2. **Entrada + entrega sozinhas:** quando o projeto sai da Proposta e tem valor, nascem as duas.
   A entrada vence no dia; a entrega vence quando o projeto vai para Publicado.
3. **Mensalidades:** o projeto em Manutenção com mensalidade e dia de vencimento ganha a cobrança do mês
   7 dias antes de vencer (para dar tempo do primeiro lembrete). Sai da manutenção, para de gerar.
4. **Página Financeiro** (`/admin/financeiro`): a receber no mês, recebido no mês, em atraso e mensalidades
   ativas (MRR). Abas A vencer, Atrasadas e Pagas.
5. **Aba Financeiro no projeto:** as cobranças daquele projeto.
6. **Régua de cobrança** no e-mail diário: 7 dias antes, 1 dia antes, no dia, 1, 7 e 15 dias depois e,
   daí em diante, a cada 15 dias. Cada aviso tem a mensagem pronta para o WhatsApp.
7. **Recibo** (`/recibo/[token]`): número sequencial, valor por extenso, referência, data e forma de
   pagamento. Português ou inglês conforme a moeda.
8. **Configurações de cobrança:** nome do emissor, documento (opcional), cidade e chave Pix, que vão nas
   mensagens e no recibo.

## O que fica de fora

| Fica de fora | Vai para |
|---|---|
| Gerar Pix/boleto e baixa automática | Etapa seguinte, com provedor |
| Emitir a NFS-e pelo painel | Depois: exige certificado digital e provedor |
| Contrato e cláusula de suspensão | Fase 5 |
| CPF/CNPJ do cliente no recibo | Fase 5 (os dados entram com o contrato) |
