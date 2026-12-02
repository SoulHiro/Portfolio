import { Hr, Section, Text } from "@react-email/components";
import { detalheLabel } from "@/modules/contatos/labels";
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

export interface ContatoNovoProps {
  id: string;
  nome: string;
  origem: string;
  origemLabel: string;
  email: string | null;
  whatsapp: string | null;
  empresa: string | null;
  etiquetas: string[];
  mensagem: string | null;
  detalhes: Record<string, string>;
  painelUrl: string;
  criadoEm: string;
}

// Aviso de contato novo. Feito para duas leituras: a sua (cartão) e a do Claude,
// que lê o bloco "dados" no fim e repassa o aviso para o app.
export function ContatoNovo(props: ContatoNovoProps) {
  const {
    nome,
    origemLabel,
    email,
    whatsapp,
    empresa,
    etiquetas,
    mensagem,
    detalhes,
  } = props;
  const dados = {
    tipo: "contato_novo",
    id: props.id,
    origem: props.origem,
    nome,
    email,
    whatsapp,
    empresa,
    etiquetas,
    detalhes,
    criado_em: props.criadoEm,
    painel: props.painelUrl,
  };

  return (
    <EmailLayout
      preview={`Contato novo (${origemLabel}): ${nome}`}
      footer={
        <FooterText>{`Aviso automático do painel — origem: ${origemLabel}`}</FooterText>
      }
    >
      <Heading>Contato novo.</Heading>

      <Section style={{ marginBottom: "24px" }}>
        {[origemLabel, ...etiquetas].map((tag) => (
          <span
            key={tag}
            style={{ display: "inline-block", margin: "0 6px 6px 0" }}
          >
            <Badge>{tag}</Badge>
          </span>
        ))}
      </Section>

      <DataCard>
        <table>
          <tbody>
            <FieldRow label="NOME" value={nome} />
            {empresa ? <FieldRow label="EMPRESA" value={empresa} /> : null}
            <FieldRow label="WHATSAPP" value={whatsapp ?? "—"} />
            <FieldRow label="EMAIL" value={email ?? "—"} />
            {Object.entries(detalhes).map(([k, v]) => (
              <FieldRow
                key={k}
                label={detalheLabel(k).toUpperCase()}
                value={v}
              />
            ))}
          </tbody>
        </table>
        {mensagem ? (
          <>
            <Hr style={{ borderColor: colors.border, margin: "16px 0" }} />
            <Paragraph>{mensagem}</Paragraph>
          </>
        ) : null}
      </DataCard>

      <Section style={{ marginTop: "24px" }}>
        <EmailButton href={props.painelUrl}>Abrir no painel →</EmailButton>
      </Section>
      {whatsapp ? (
        <Section style={{ marginTop: "12px" }}>
          <EmailButton href={`https://wa.me/${whatsapp}`}>
            Responder no WhatsApp →
          </EmailButton>
        </Section>
      ) : null}

      <Hr style={{ borderColor: colors.border, margin: "32px 0 16px" }} />
      <Text
        style={{ color: colors.muted, fontSize: "11px", margin: "0 0 8px" }}
      >
        dados (para automação):
      </Text>
      <Text
        style={{
          color: colors.accent,
          fontFamily: "ui-monospace, Menlo, Consolas, monospace",
          fontSize: "11px",
          lineHeight: "16px",
          whiteSpace: "pre-wrap",
          wordBreak: "break-all",
          margin: 0,
        }}
      >
        {JSON.stringify(dados, null, 2)}
      </Text>
    </EmailLayout>
  );
}
