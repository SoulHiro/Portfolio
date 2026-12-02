import { Hr, Section } from "@react-email/components";
import {
  Badge,
  colors,
  DataCard,
  EmailButton,
  EmailLayout,
  FieldRow,
  FooterText,
  Heading,
  Paragraph,
} from "./email-layout";

type Props = {
  name: string;
  whatsapp: string;
  email: string;
  kinds: string;
  budget: string;
  deadline: string;
  about: string;
  locale: string;
};

export function PedidoNotification({
  name,
  whatsapp,
  email,
  kinds,
  budget,
  deadline,
  about,
  locale,
}: Props) {
  return (
    <EmailLayout
      preview={`Novo pedido de orçamento de ${name} — ${kinds}`}
      footer={
        <>
          <FooterText>Notificação automática — Victor M. Santos</FooterText>
          <FooterText>{`Enviado pela página de serviços (${locale})`}</FooterText>
        </>
      }
    >
      <Heading>Novo pedido de orçamento.</Heading>

      <Section style={{ marginBottom: "24px" }}>
        <Badge>{kinds}</Badge>
      </Section>

      <DataCard>
        <table>
          <tbody>
            <FieldRow label="NOME" value={name} />
            <FieldRow label="WHATSAPP" value={whatsapp} />
            <FieldRow label="EMAIL" value={email || "—"} />
            <FieldRow label="ORÇAMENTO" value={budget} />
            <FieldRow label="PRAZO" value={deadline} />
          </tbody>
        </table>
        <Hr style={{ borderColor: colors.border, margin: "16px 0" }} />
        <Paragraph>{about}</Paragraph>
      </DataCard>

      <Section style={{ marginTop: "24px" }}>
        <EmailButton
          href={`https://wa.me/${whatsapp}`}
        >{`Responder no WhatsApp → ${name}`}</EmailButton>
      </Section>
    </EmailLayout>
  );
}
