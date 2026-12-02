import { Section, Text } from "@react-email/components";
import {
  colors,
  DataCard,
  EmailButton,
  EmailLayout,
  FieldRow,
  FooterText,
  Heading,
  Paragraph,
} from "./email-layout";

function primeiroNome(nome: string) {
  return nome.trim().split(/\s+/)[0] || "Olá";
}

// Link para o cliente ler e assinar
export function EmailContratoEnviado({
  nome,
  numero,
  projeto,
  url,
  aditivo,
}: {
  nome: string;
  numero: string;
  projeto: string;
  url: string;
  aditivo: boolean;
}) {
  const doc = aditivo ? "aditivo" : "contrato";
  return (
    <EmailLayout
      preview={`${aditivo ? "Aditivo" : "Contrato"} nº ${numero} pronto para assinatura`}
      footer={
        <FooterText>{`${aditivo ? "Aditivo" : "Contrato"} nº ${numero} · ${projeto}`}</FooterText>
      }
    >
      <Heading>{`Oi, ${primeiroNome(nome)}.`}</Heading>
      <Paragraph>
        {`O ${doc} do projeto "${projeto}" está pronto. Pelo link abaixo você lê tudo com calma, confere os seus dados e assina. A assinatura é confirmada por um código enviado para este e-mail.`}
      </Paragraph>
      <Section style={{ margin: "24px 0" }}>
        <EmailButton href={url}>{`Ler e assinar o ${doc} →`}</EmailButton>
      </Section>
      <Paragraph muted>
        Se tiver qualquer dúvida antes de assinar, é só responder este e-mail.
      </Paragraph>
    </EmailLayout>
  );
}

// Código de confirmação da assinatura
export function EmailCodigoContrato({
  nome,
  numero,
  codigo,
}: {
  nome: string;
  numero: string;
  codigo: string;
}) {
  return (
    <EmailLayout
      preview={`Código para assinar o contrato nº ${numero}: ${codigo}`}
      footer={<FooterText>{`Contrato nº ${numero}`}</FooterText>}
    >
      <Heading>{`Oi, ${primeiroNome(nome)}.`}</Heading>
      <Paragraph>
        Use este código para confirmar a assinatura. Ele vale por 10 minutos.
      </Paragraph>
      <Text
        style={{
          fontFamily: "ui-monospace, Menlo, Consolas, monospace",
          fontSize: "32px",
          letterSpacing: "8px",
          color: colors.foreground,
          margin: "16px 0 24px",
        }}
      >
        {codigo}
      </Text>
      <Paragraph muted>
        Se não foi você que pediu, ignore este e-mail: sem o código, ninguém
        consegue assinar em seu nome.
      </Paragraph>
    </EmailLayout>
  );
}

// Cópia assinada para as duas partes, com o PDF anexo
export function EmailContratoAssinado({
  numero,
  projeto,
  nome,
  assinadoEm,
  hash,
  url,
}: {
  numero: string;
  projeto: string;
  nome: string;
  assinadoEm: string;
  hash: string;
  url: string;
}) {
  return (
    <EmailLayout
      preview={`Contrato nº ${numero} assinado`}
      footer={<FooterText>{`Contrato nº ${numero} · ${projeto}`}</FooterText>}
    >
      <Heading>Contrato assinado.</Heading>
      <Paragraph>
        {`O contrato nº ${numero} do projeto "${projeto}" foi assinado. A cópia em PDF está anexa e também fica disponível no link abaixo.`}
      </Paragraph>
      <DataCard>
        <FieldRow label="Assinado por" value={nome} />
        <FieldRow label="Em" value={assinadoEm} />
        <FieldRow label="SHA-256" value={hash} />
      </DataCard>
      <Section style={{ margin: "24px 0" }}>
        <EmailButton href={url}>Ver o contrato →</EmailButton>
      </Section>
      <Paragraph muted>
        O código SHA-256 identifica o texto exato que foi assinado: qualquer
        alteração no documento muda esse código.
      </Paragraph>
    </EmailLayout>
  );
}
