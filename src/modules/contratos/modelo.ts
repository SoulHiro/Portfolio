// Textos-modelo do contrato e do aditivo. Fonte: docs/contrato-modelo.md (v2).
// {{campo}} = preenchido pelos dados do contrato; [[se x]] … [[fim]] = trecho condicional.
// Mudou o texto? Suba a versão: ela fica gravada em cada contrato assinado.

export const MODELO_VERSAO = "v2-2026-12-02";

export const TEXTO_CONTRATO = `## CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE DESENVOLVIMENTO DE SOFTWARE

**Contrato nº {{contrato.numero}}**

### PARTES

**CONTRATANTE:**
[[se pj]]
{{contratante.razao_social}}, inscrita no CNPJ sob o nº {{contratante.documento}}, com sede em
{{contratante.endereco}}, neste ato representada por {{contratante.representante}}, CPF nº
{{contratante.representante_cpf}}, que declara ter poderes para assinar este contrato em nome dela.
[[fim]]
[[se pf]]
{{contratante.nome}}, inscrito(a) no CPF sob o nº {{contratante.documento}}, residente em
{{contratante.endereco}}.
[[fim]]
E-mail: {{contratante.email}} · WhatsApp: {{contratante.whatsapp}}

**CONTRATADA:** {{contratada.razao_social}}, inscrita no CNPJ sob o nº {{contratada.cnpj}}, com sede em
{{contratada.endereco}}, neste ato representada por {{contratada.representante}}.
E-mail: {{contratada.email}} · WhatsApp: {{contratada.whatsapp}}

### 1. OBJETO E ESCOPO

1.1. A CONTRATADA desenvolverá para o CONTRATANTE o projeto **{{projeto.nome}}** ({{projeto.tipo}}),
composto **exclusivamente** pelos itens abaixo (o "Escopo"):

{{projeto.escopo_itens}}

1.2. **O que não estiver listado em 1.1 está fora do Escopo**, inclusive: novas páginas, telas ou
funcionalidades; produção de textos e fotografias; identidade visual; imagens de bancos pagos; plugins,
APIs ou serviços pagos de terceiros. Itens fora do Escopo só são feitos mediante orçamento aprovado por
escrito.

1.3. O projeto é desenvolvido diretamente em código, sem etapa separada de layout. O visual é
apresentado ao CONTRATANTE já funcionando, na apresentação da cláusula 2.4.

### 2. ETAPAS, PRAZOS E APROVAÇÃO

2.1. **Início:** o trabalho começa após a compensação da entrada (cláusula 3.2). Nada é produzido antes
disso.

2.2. **Briefing:** em até 7 dias da compensação da entrada, as Partes fazem a reunião de briefing, e o
CONTRATANTE envia os textos, imagens, logotipos, acessos e informações necessários, em até 10 dias da
reunião.

2.3. **Prazo:** a apresentação acontece em até **{{projeto.prazo_dias}} dias úteis** após o recebimento
do material completo. **Enquanto a CONTRATADA aguardar material, resposta ou aprovação do CONTRATANTE,
o prazo fica suspenso.**

2.4. **Apresentação:** a CONTRATADA apresenta o projeto funcionando em reunião online e disponibiliza
uma prévia para avaliação (cláusula 2.10).

2.5. **Aprovação:** após a apresentação, o CONTRATANTE tem **5 dias úteis** para aprovar ou enviar a
lista de ajustes. Sem manifestação nesse prazo, o projeto é considerado **aprovado**.

2.6. **Rodadas de revisão:** estão incluídas **2 rodadas**. Cada rodada é **uma única lista**, enviada
por escrito no prazo de 5 dias úteis; pedidos enviados depois da lista, dentro do mesmo prazo, entram na
mesma rodada. Entregues os ajustes da rodada, abre-se novo prazo de 5 dias úteis, com as mesmas regras.

2.7. **Fim das revisões:** entregues os ajustes da **segunda rodada**, o projeto é considerado
**aprovado**, salvo a existência de **erro** (cláusula 2.8), que será corrigido sem custo e sem impedir a
aprovação. Novas rodadas são orçadas à parte.

2.8. **Erro x ajuste:** "erro" é um item do Escopo que não funciona como descrito em 1.1. Preferências
de aparência, de texto ou de organização, e qualquer item não descrito em 1.1, são "ajustes" e contam
como rodada de revisão.

2.9. **Cliente sem resposta:** se o CONTRATANTE ficar **30 dias** sem enviar material, aprovar ou
responder, o projeto é pausado. Chegando a **60 dias**, a CONTRATADA pode encerrar o contrato por culpa
do CONTRATANTE, aplicando-se a cláusula 10.2.

2.10. **Prévia:** a prévia é hospedada na conta da CONTRATADA, protegida por senha, e serve **apenas
para avaliação**. É proibido publicar, copiar, reproduzir ou usar comercialmente a prévia ou qualquer
parte dela antes do pagamento integral. O uso indevido torna o saldo devido de imediato e sujeita o
CONTRATANTE a multa de 20% do valor total, sem prejuízo de indenização. A CONTRATADA pode desativar a
prévia a qualquer momento antes da quitação.

2.11. **Publicação e treinamento:** após a compensação do saldo, a CONTRATADA publica o projeto no
domínio do CONTRATANTE em até 3 dias úteis e faz **1 sessão de treinamento online de até 1 hora**,
agendada em até 15 dias da publicação. Se o CONTRATANTE não agendar nesse prazo, o treinamento é
considerado cumprido.

2.12. Aprovações, listas de ajustes e avisos enviados por e-mail ou WhatsApp, nos endereços informados
nas Partes, valem como manifestação por escrito.

### 3. PREÇO E PAGAMENTO

3.1. Pelo projeto, o CONTRATANTE pagará **{{valor.total}} ({{valor.total_extenso}})**.

3.2. Forma de pagamento:
a) **Entrada de {{valor.entrada_pct}}%, {{valor.entrada}}**, na assinatura;
b) **Saldo de {{valor.saldo_pct}}%, {{valor.saldo}}**, em até 3 dias úteis da aprovação (expressa, por
silêncio ou pelo fim das revisões, cláusulas 2.5 a 2.7). **A publicação só acontece após a compensação
do saldo.**

3.3. **Os pagamentos são feitos exclusivamente por Pix para a chave {{contratada.chave_pix}}, de
titularidade da CONTRATADA ({{contratada.razao_social}}).** Pagamento feito a qualquer outra conta, chave
ou pessoa não quita a obrigação. A CONTRATADA nunca pede pagamento em outra conta; em caso de dúvida, o
CONTRATANTE deve confirmar pelo telefone informado nas Partes.

3.4. Pedido de devolução de Pix (MED) ou contestação de pagamento devido, feito sem fundamento, não
extingue a dívida e autoriza a cobrança imediata do valor, com os encargos da cláusula 3.6.

3.5. A CONTRATADA emite nota fiscal de serviço (NFS-e) de cada pagamento. Os tributos da CONTRATADA
estão incluídos no preço.

3.6. **Atraso:** valores pagos após o vencimento têm multa de 2%, juros de 1% ao mês, proporcionais aos
dias, e correção monetária pelo IPCA. Após 30 dias de atraso, a CONTRATADA pode levar o débito a
protesto, incluir o nome do CONTRATANTE em cadastros de inadimplentes e cobrá-lo judicialmente.

3.7. **Até o pagamento integral**, não são feitas a publicação no domínio definitivo, a entrega do
código-fonte nem a transferência de acessos.

[[se mensalidade]]
### 4. MANUTENÇÃO MENSAL

4.1. A manutenção começa na publicação. A mensalidade é de **{{mensalidade.valor}}
({{mensalidade.valor_extenso}})**, com vencimento todo dia **{{mensalidade.dia}}**, pela forma da
cláusula 3.3. A primeira vence no dia {{mensalidade.dia}} do mês seguinte ao da publicação.

4.2. **A mensalidade remunera um serviço contínuo**, independente da garantia da cláusula 5: hospedagem
do projeto na conta da CONTRATADA; monitoramento de funcionamento; atualizações de segurança e de
dependências; cópias de segurança; e até **{{mensalidade.alteracoes}} pequenas alterações de conteúdo
por mês** (troca de texto, imagem, telefone, horário ou preço), de até 30 minutos cada, não cumulativas.

4.3. **Não inclui:** novas páginas ou funcionalidades, redesenho, registro e renovação do domínio (pagos
pelo CONTRATANTE ao registrador) e serviços pagos de terceiros.

4.4. O valor é reajustado a cada 12 meses pelo IPCA acumulado do período.

4.5. **Suspensão por atraso:** com 10 dias de atraso, a CONTRATADA envia aviso por escrito. Não pago o
débito em até 15 dias após o aviso, a CONTRATADA pode suspender o projeto e os serviços até a
regularização. Arquivos e dados são guardados por 60 dias após a suspensão; depois disso, a CONTRATADA
não é obrigada a mantê-los. A reativação ocorre em até 2 dias úteis após o pagamento. A CONTRATADA não
responde por prejuízos decorrentes de suspensão feita conforme esta cláusula.

4.6. A manutenção não tem prazo mínimo. Qualquer das Partes pode encerrá-la com aviso por escrito de
**30 dias**, pagando-se a mensalidade do período de aviso. No encerramento, **quitados todos os
débitos**, a CONTRATADA entrega o código-fonte e auxilia a transferência da hospedagem para conta
indicada pelo CONTRATANTE, em até 10 dias úteis.
[[fim]]
[[se sem mensalidade]]
### 4. HOSPEDAGEM

4.1. Sem contrato de manutenção, o projeto é publicado em hospedagem e domínio **em nome e por conta do
CONTRATANTE**, que cria as contas necessárias e paga diretamente aos fornecedores. Após a publicação, a
CONTRATADA não responde pela disponibilidade dessas contas.
[[fim]]

### 5. GARANTIA

5.1. A CONTRATADA corrige, sem custo, **erros** (cláusula 2.8) informados por escrito em até **90 dias**
da publicação, em até 5 dias úteis do aviso.

5.2. A garantia não cobre: ajustes, novos itens ou mudanças de Escopo; alterações feitas pelo CONTRATANTE
ou por terceiros; falhas de serviços de terceiros (hospedagem, domínio, e-mail, APIs).

### 6. OBRIGAÇÕES DO CONTRATANTE

6.1. Fornecer material, respostas e aprovações nos prazos da cláusula 2 e indicar uma pessoa
responsável pelas aprovações.

6.2. Garantir que possui os direitos de uso de todo texto, imagem, marca e conteúdo que enviar,
respondendo sozinho por reclamações de terceiros sobre esse material.

6.3. Manter o domínio registrado e renovado em seu nome.

### 7. PROPRIEDADE INTELECTUAL E PORTFÓLIO

7.1. **Somente após o pagamento integral**, o CONTRATANTE passa a ser titular do código-fonte e do
visual desenvolvidos especificamente para o projeto. Até lá, tudo o que for produzido, inclusive a
prévia, pertence à CONTRATADA, e o CONTRATANTE não tem licença de uso.

7.2. Bibliotecas de código aberto e serviços de terceiros seguem suas próprias licenças. Componentes
genéricos, ferramentas internas e o conhecimento técnico da CONTRATADA continuam dela e podem ser
reutilizados em outros trabalhos.

7.3. A CONTRATADA pode exibir o projeto em seu portfólio, salvo pedido de sigilo por escrito do
CONTRATANTE.

### 8. CONFIDENCIALIDADE E PROTEÇÃO DE DADOS

8.1. As Partes mantêm em sigilo as informações confidenciais da outra, durante e após este contrato.

8.2. O CONTRATANTE é o **controlador** dos dados pessoais coletados pelo projeto; a CONTRATADA atua como
**operadora**, tratando-os apenas para executar este contrato, conforme a Lei nº 13.709/2018 (LGPD). Cabe
ao CONTRATANTE definir a finalidade do tratamento e manter política de privacidade adequada.

### 9. RESPONSABILIDADE

9.1. A CONTRATADA não responde por indisponibilidade ou falhas de serviços de terceiros, por lucros
cessantes ou danos indiretos. Sua responsabilidade total fica limitada ao valor efetivamente pago neste
contrato.

### 10. ENCERRAMENTO

10.1. **Desistência antes do briefing:** se o CONTRATANTE desistir antes da reunião de briefing, a
entrada é devolvida, descontados 10% do valor total pela reserva de agenda. Quando o CONTRATANTE for
consumidor e o contrato tiver sido feito à distância, fica garantido o direito de arrependimento de 7
dias do art. 49 do Código de Defesa do Consumidor.

10.2. **Desistência ou abandono durante o desenvolvimento** (inclusive a cláusula 2.9): a entrada fica
retida integralmente, como remuneração pelo trabalho feito e pela agenda reservada, e **nada do que foi
produzido é entregue**. Se o CONTRATANTE quiser receber o que foi produzido, deve pagar o valor total.

10.3. **Após a apresentação:** o valor total é devido, e o projeto é entregue após a quitação.

10.4. **Atraso de pagamento:** o atraso de qualquer valor por mais de 30 dias permite à CONTRATADA
encerrar o contrato, aplicando-se as cláusulas 10.2 ou 10.3 conforme a etapa, sem prejuízo da cobrança.

10.5. **Falha da CONTRATADA:** se a CONTRATADA, por culpa exclusiva dela, atrasar a apresentação em mais
de 15 dias úteis além do prazo (já descontadas as suspensões da cláusula 2.3) e não a fizer em até 10 dias
úteis após aviso por escrito, o CONTRATANTE pode encerrar o contrato e receber a entrada de volta.

### 11. DISPOSIÇÕES GERAIS

11.1. **Assinatura eletrônica:** as Partes reconhecem como válida a assinatura deste contrato por meio
eletrônico, inclusive por aceite com código de confirmação enviado ao e-mail do CONTRATANTE, com registro
de data, hora, IP e código de verificação do documento, nos termos do art. 10, § 2º, da MP nº
2.200-2/2001. O pagamento da entrada confirma a aceitação deste contrato.

11.2. Este contrato substitui qualquer acordo anterior sobre o mesmo objeto. Alterações só valem por
escrito. A tolerância de uma Parte com o descumprimento da outra não altera o contrato.

11.3. Fica eleito o foro da comarca de **São Paulo/SP** para resolver questões deste contrato.

{{contrato.cidade}}, {{contrato.data_extenso}}.
`;

export const TEXTO_ADITIVO = `## ADITIVO Nº {{aditivo.numero}} AO CONTRATO Nº {{contrato_pai.numero}}

### PARTES

As mesmas Partes do Contrato nº {{contrato_pai.numero}}:

**CONTRATANTE:**
[[se pj]]
{{contratante.razao_social}}, CNPJ nº {{contratante.documento}}, representada por
{{contratante.representante}}, CPF nº {{contratante.representante_cpf}}, que declara ter poderes para
assinar este aditivo em nome dela.
[[fim]]
[[se pf]]
{{contratante.nome}}, CPF nº {{contratante.documento}}.
[[fim]]

**CONTRATADA:** {{contratada.razao_social}}, CNPJ nº {{contratada.cnpj}}.

### 1. OBJETO

1.1. Este aditivo acrescenta ao projeto **{{projeto.nome}}** os itens abaixo:

{{aditivo.itens}}

[[se observacao]]
1.2. {{aditivo.descricao}}
[[fim]]

### 2. PRAZO

2.1. A apresentação dos itens deste aditivo acontece em até **{{projeto.prazo_dias}} dias úteis** após a
compensação da entrada e o recebimento do material necessário.

### 3. PREÇO E PAGAMENTO

3.1. Pelos itens deste aditivo, o CONTRATANTE pagará **{{valor.total}} ({{valor.total_extenso}})**:
a) **entrada de {{valor.entrada_pct}}%, {{valor.entrada}}**, na assinatura, e o trabalho começa após a
compensação;
b) **saldo de {{valor.saldo_pct}}%, {{valor.saldo}}**, em até 3 dias úteis da aprovação dos itens.

3.2. Os pagamentos são feitos exclusivamente por Pix para a chave {{contratada.chave_pix}}, de
titularidade da CONTRATADA, conforme a cláusula 3.3 do contrato original.

### 4. DEMAIS CONDIÇÕES

4.1. Aplicam-se a este aditivo todas as cláusulas do Contrato nº {{contrato_pai.numero}}, inclusive as de
aprovação e rodadas de revisão (2 rodadas para os itens deste aditivo), prévia, pagamento, atraso,
propriedade intelectual, garantia e encerramento.

4.2. Ficam mantidas todas as demais cláusulas do contrato original que não forem alteradas por este
aditivo.

4.3. As Partes reconhecem como válida a assinatura deste aditivo por meio eletrônico, nos termos da
cláusula 11.1 do contrato original.

{{contrato.cidade}}, {{contrato.data_extenso}}.
`;
