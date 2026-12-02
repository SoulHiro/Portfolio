# Modelo único de contrato (rascunho para revisão jurídica)

> Junta o "Modelo 1 – Pagamento Único" e o "Modelo 2 – Pagamento Único + Mensalidade".
> `{{campo}}` = preenchido pelo painel. `[[se mensalidade]] … [[fim]]` = só aparece quando o projeto
> tem mensalidade. `[[se pj]] … [[fim]]` = só quando o contratante é empresa.
> Decisões de 02/12/2026: aprovação em 5 dias úteis, 2 rodadas de ajustes, pausa em 30 dias sem
> material, conclusão em 60, garantia de 90 dias, suspensão com aviso, sem fidelidade, foro São Paulo/SP.
> **Antes do primeiro uso, um advogado revisa este texto.**

---

## CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE DESENVOLVIMENTO DE SOFTWARE

**Contrato nº {{contrato.numero}}**

### PARTES

**CONTRATANTE:**
[[se pj]]
{{contratante.razao_social}}, inscrita no CNPJ sob o nº {{contratante.documento}}, com sede em
{{contratante.endereco}}, neste ato representada por {{contratante.representante}}, CPF nº
{{contratante.representante_cpf}}.
[[fim]]
[[se pf]]
{{contratante.nome}}, inscrito(a) no CPF sob o nº {{contratante.documento}}, residente em
{{contratante.endereco}}.
[[fim]]
E-mail: {{contratante.email}} · WhatsApp: {{contratante.whatsapp}}

**CONTRATADA:** {{contratada.razao_social}}, inscrita no CNPJ sob o nº {{contratada.cnpj}}, com sede em
{{contratada.endereco}}, neste ato representada por {{contratada.representante}}.
E-mail: {{contratada.email}} · WhatsApp: {{contratada.whatsapp}}

As partes, em conjunto "Partes", celebram este contrato, que se rege pelas cláusulas a seguir.

### 1. OBJETO E ESCOPO

1.1. A CONTRATADA desenvolverá para o CONTRATANTE o projeto **{{projeto.nome}}** ({{projeto.tipo}}),
conforme o escopo abaixo, que faz parte deste contrato:

{{projeto.escopo}}

1.2. O projeto será responsivo (adaptado a computador, tablet e celular) e publicado em domínio
registrado em nome do CONTRATANTE.

1.3. **Fora do escopo:** tudo o que não estiver descrito em 1.1, como novas páginas ou funcionalidades,
produção de textos, fotografias, identidade visual, imagens de bancos pagos, plugins ou serviços pagos
de terceiros. Itens fora do escopo podem ser contratados à parte, mediante orçamento aprovado por escrito.

### 2. PRAZO, MATERIAL E APROVAÇÃO

2.1. O prazo de entrega da prévia é de **{{projeto.prazo_dias}} dias úteis**, contados a partir do
último destes eventos: (a) compensação da entrada (cláusula 3.2); (b) recebimento de todo o material
previsto no item 2.2.

2.2. O CONTRATANTE fornecerá, em até 10 dias da assinatura, os textos, imagens, logotipos, acessos e
informações necessários. **Enquanto a CONTRATADA aguardar material ou resposta do CONTRATANTE, o prazo
fica suspenso.**

2.3. Se o CONTRATANTE ficar **30 dias** sem enviar material ou responder, o projeto será pausado. Se a
pausa chegar a **60 dias**, o projeto será considerado concluído com o que tiver sido produzido, e o
saldo (cláusula 3.2) vencerá de imediato.

2.4. **Aprovação:** entregue a prévia, o CONTRATANTE terá **5 dias úteis** para aprová-la ou enviar,
de uma só vez e por escrito, os ajustes desejados **dentro do escopo**. Sem manifestação nesse prazo,
a entrega será considerada **aprovada**.

2.5. Estão incluídas **2 rodadas de ajustes**. Rodadas adicionais ou mudanças de escopo serão orçadas à
parte.

2.6. Aprovações e avisos feitos por e-mail ou WhatsApp, nos endereços informados nas Partes, valem
como manifestação por escrito.

### 3. PREÇO E PAGAMENTO

3.1. Pelo projeto, o CONTRATANTE pagará **{{valor.total}} ({{valor.total_extenso}})**.

3.2. O pagamento será feito assim:
a) **Entrada de {{valor.entrada_pct}}%, {{valor.entrada}}**, na assinatura. **O trabalho começa após a
compensação da entrada.**
b) **Saldo de {{valor.saldo_pct}}%, {{valor.saldo}}**, na aprovação da entrega (cláusula 2.4), antes da
publicação no domínio definitivo.

3.3. **Os pagamentos serão feitos exclusivamente por Pix para a chave {{contratada.chave_pix}}, de
titularidade da CONTRATADA ({{contratada.razao_social}}).** Pagamento feito a qualquer outra conta,
chave ou pessoa não quita a obrigação. A CONTRATADA nunca pedirá pagamento em outra conta; em caso de
dúvida, o CONTRATANTE deve confirmar pelo telefone informado nas Partes.

3.4. A CONTRATADA emitirá nota fiscal de serviço (NFS-e) de cada pagamento. Os tributos da CONTRATADA
estão incluídos no preço.

3.5. **Atraso:** valores pagos após o vencimento terão multa de 2%, juros de 1% ao mês, proporcionais
aos dias de atraso, e correção monetária pelo IPCA. Após 30 dias de atraso, a CONTRATADA poderá levar o
débito a protesto, incluir o nome do CONTRATANTE em cadastros de inadimplentes e cobrá-lo judicialmente.

3.6. **Até o pagamento integral**, o projeto permanece em ambiente de prévia sob a conta da CONTRATADA, e
não serão feitas a publicação no domínio definitivo, a entrega do código-fonte nem a transferência de
acessos.

[[se mensalidade]]
### 4. MANUTENÇÃO MENSAL

4.1. A partir da publicação, o CONTRATANTE pagará a mensalidade de **{{mensalidade.valor}}
({{mensalidade.valor_extenso}})**, com vencimento todo dia **{{mensalidade.dia}}**, pela forma da
cláusula 3.3. A primeira mensalidade vence no mês seguinte ao da publicação.

4.2. **A mensalidade inclui:** hospedagem do site na conta da CONTRATADA; atualizações de segurança e
de dependências; correção de erros; monitoramento de funcionamento; e até
**{{mensalidade.alteracoes}} pequenas alterações de conteúdo por mês** (trocar texto, imagem, telefone
ou horário), não cumulativas.

4.3. **Não inclui:** novas páginas ou funcionalidades, redesenho, registro e renovação do domínio
(pagos pelo CONTRATANTE diretamente ao registrador) e serviços pagos de terceiros.

4.4. O valor será reajustado a cada 12 meses pelo IPCA acumulado do período.

4.5. **Suspensão por atraso:** com 10 dias de atraso, a CONTRATADA enviará aviso por escrito. Se o
débito não for pago em até 15 dias após o aviso, a CONTRATADA poderá suspender o site e os serviços até
a regularização. Os arquivos e dados serão guardados por 60 dias após a suspensão; depois disso, a
CONTRATADA não é obrigada a mantê-los. A reativação ocorre em até 2 dias úteis após o pagamento. A
CONTRATADA não responde por prejuízos decorrentes de suspensão feita conforme esta cláusula.

4.6. A manutenção não tem prazo mínimo. Qualquer das Partes pode encerrá-la com aviso por escrito de
**30 dias**, pagando-se a mensalidade do período de aviso. No encerramento, quitado o débito, a
CONTRATADA entregará o código-fonte e auxiliará a transferência da hospedagem para conta indicada pelo
CONTRATANTE.
[[fim]]

### 5. GARANTIA

5.1. A CONTRATADA corrigirá, sem custo, erros de funcionamento do que foi entregue dentro do escopo,
informados em até **90 dias** da publicação.

5.2. A garantia não cobre: alterações feitas pelo CONTRATANTE ou por terceiros; falhas de serviços de
terceiros (hospedagem, domínio, e-mail, APIs); mudanças de conteúdo ou de escopo.

### 6. OBRIGAÇÕES DO CONTRATANTE

6.1. Fornecer material e respostas nos prazos da cláusula 2 e indicar uma pessoa responsável pelas
aprovações.

6.2. Garantir que possui os direitos de uso de todo texto, imagem, marca e conteúdo que enviar,
respondendo sozinho por reclamações de terceiros sobre esse material.

6.3. Manter o domínio registrado e renovado em seu nome.

### 7. PROPRIEDADE INTELECTUAL E PORTFÓLIO

7.1. **Após o pagamento integral**, o CONTRATANTE passa a ser titular do código-fonte e do layout
desenvolvidos especificamente para o projeto. Até lá, a CONTRATADA mantém a titularidade, e o uso pelo
CONTRATANTE depende da quitação.

7.2. Bibliotecas de código aberto e serviços de terceiros seguem suas próprias licenças. Componentes
genéricos, ferramentas internas e o conhecimento técnico da CONTRATADA continuam dela e podem ser
reutilizados em outros trabalhos.

7.3. A CONTRATADA poderá exibir o projeto em seu portfólio, salvo pedido de sigilo por escrito do
CONTRATANTE.

### 8. CONFIDENCIALIDADE E PROTEÇÃO DE DADOS

8.1. As Partes manterão em sigilo as informações confidenciais da outra, durante e após este contrato.

8.2. O CONTRATANTE é o **controlador** dos dados pessoais coletados pelo site (formulários, cadastros);
a CONTRATADA atua como **operadora**, tratando esses dados apenas para executar este contrato e conforme
a Lei nº 13.709/2018 (LGPD). Cabe ao CONTRATANTE definir a finalidade do tratamento e manter política de
privacidade adequada.

### 9. RESPONSABILIDADE

9.1. A CONTRATADA não responde por indisponibilidade ou falhas de serviços de terceiros, por lucros
cessantes ou danos indiretos. Sua responsabilidade total fica limitada ao valor efetivamente pago neste
contrato.

### 10. RESCISÃO

10.1. Qualquer Parte pode rescindir este contrato por escrito. Se o CONTRATANTE desistir durante o
desenvolvimento, será devido à CONTRATADA, conforme a etapa em que o projeto estiver:

| Etapa | Valor devido |
|---|---|
| Até o fim do briefing | 30% do valor total |
| Design | 60% do valor total |
| Desenvolvimento | 85% do valor total |
| Revisão ou depois | 100% do valor total |

O que já tiver sido pago será abatido; a diferença, para mais ou para menos, será acertada em até 10
dias. Quitado o valor devido, o CONTRATANTE recebe o que tiver sido produzido.

10.2. O atraso de qualquer pagamento por mais de 30 dias permite à CONTRATADA rescindir o contrato, sem
prejuízo da cobrança dos valores devidos.

### 11. DISPOSIÇÕES GERAIS

11.1. **Assinatura eletrônica:** as Partes reconhecem como válida a assinatura deste contrato por meio
eletrônico, inclusive por aceite com código de confirmação enviado ao e-mail do CONTRATANTE, com registro
de data, hora, IP e código de verificação do documento, nos termos do art. 10, § 2º, da MP nº
2.200-2/2001.

11.2. Este contrato substitui qualquer acordo anterior sobre o mesmo objeto. Alterações só valem por
escrito.

11.3. Fica eleito o foro da comarca de **São Paulo/SP** para resolver questões deste contrato.

{{contrato.cidade}}, {{contrato.data_extenso}}.

**Registro de aceite eletrônico**
Aceito por {{aceite.nome}} ({{aceite.email}}) em {{aceite.data_hora}}, IP {{aceite.ip}}.
Código de verificação do documento (SHA-256): {{aceite.hash}}
