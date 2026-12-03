import { Hr, Link, Section, Text } from "@react-email/components";
import type { ItemAviso } from "@/modules/projetos/aviso-diario";
import {
  colors,
  DataCard,
  EmailButton,
  EmailLayout,
  FooterText,
  Heading,
} from "./email-layout";

export const SECOES: { tipo: ItemAviso["tipo"]; titulo: string }[] = [
  { tipo: "cobranca_atrasada", titulo: "Cobranças atrasadas" },
  { tipo: "cobranca_lembrete", titulo: "Cobranças para lembrar" },
  { tipo: "nota_pendente", titulo: "Notas fiscais por emitir" },
  { tipo: "conta_a_pagar", titulo: "Contas a pagar" },
  { tipo: "revisao_silencio", titulo: "Aprovação por silêncio" },
  { tipo: "atrasado", titulo: "Atrasados" },
  { tipo: "vencendo", titulo: "Vencendo em até 3 dias" },
  { tipo: "etapa_estourada", titulo: "Etapa passou do tempo ideal" },
  { tipo: "proposta_parada", titulo: "Propostas paradas" },
  { tipo: "contato_sem_resposta", titulo: "Contatos sem resposta" },
];

// Resumo da manhã. Mesmo formato do aviso de contato: cartões para você,
// bloco "dados" no fim para o Claude ler e repassar para o app.
export function AvisoDiario({
  itens,
  data,
  painelUrl,
}: {
  itens: ItemAviso[];
  data: string;
  painelUrl: string;
}) {
  const dados = { tipo: "aviso_diario", data, total: itens.length, itens };

  return (
    <EmailLayout
      preview={`${itens.length} ${itens.length === 1 ? "coisa pede" : "coisas pedem"} atenção hoje`}
      footer={<FooterText>{`Aviso diário do painel — ${data}`}</FooterText>}
    >
      <Heading>Bom dia.</Heading>

      {SECOES.map((secao) => {
        const lista = itens.filter((i) => i.tipo === secao.tipo);
        if (lista.length === 0) return null;
        return (
          <Section key={secao.tipo} style={{ marginBottom: "20px" }}>
            <Text
              style={{
                color: colors.muted,
                fontSize: "11px",
                letterSpacing: "0.1em",
                margin: "0 0 8px",
              }}
            >
              {`${secao.titulo.toUpperCase()} · ${lista.length}`}
            </Text>
            <DataCard>
              {lista.map((item, i) => (
                <Section
                  key={`${item.tipo}-${i}`}
                  style={{ padding: i === 0 ? "0 0 10px" : "10px 0" }}
                >
                  <Link
                    href={item.url}
                    style={{
                      color: colors.foreground,
                      fontSize: "14px",
                      textDecoration: "underline",
                    }}
                  >
                    {item.titulo}
                  </Link>
                  <Text
                    style={{
                      color: colors.accent,
                      fontSize: "13px",
                      margin: "2px 0 0",
                    }}
                  >
                    {item.detalhe}
                  </Text>
                  {item.whatsapp ? (
                    <Link
                      href={item.whatsapp}
                      style={{
                        color: colors.foreground,
                        fontSize: "13px",
                        textDecoration: "underline",
                      }}
                    >
                      Mandar no WhatsApp →
                    </Link>
                  ) : null}
                </Section>
              ))}
            </DataCard>
          </Section>
        );
      })}

      <Section style={{ marginTop: "8px" }}>
        <EmailButton href={painelUrl}>Abrir o painel →</EmailButton>
      </Section>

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
