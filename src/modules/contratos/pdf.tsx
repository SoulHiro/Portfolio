import "server-only";
import {
  Document,
  Font,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { RegistroAceite, RegistroEnvio } from "@/db/schema";
import type { Bloco } from "./render";

// Sem hifenização automática: "CONTRATANTE" nunca vira "CON-TRATANTE"
Font.registerHyphenationCallback((palavra) => [palavra]);

const estilos = StyleSheet.create({
  pagina: {
    paddingTop: 56,
    paddingBottom: 64,
    paddingHorizontal: 60,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.5,
    color: "#111",
  },
  titulo: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 10,
  },
  secao: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    marginTop: 12,
    marginBottom: 4,
  },
  paragrafo: { marginBottom: 6, textAlign: "justify" },
  item: { flexDirection: "row", marginBottom: 3, paddingLeft: 10 },
  marcador: { width: 10 },
  negrito: { fontFamily: "Helvetica-Bold" },
  registro: {
    marginTop: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: "#999",
    fontSize: 8.5,
    lineHeight: 1.45,
  },
  registroTitulo: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    marginBottom: 6,
  },
  linha: { flexDirection: "row" },
  rotulo: { width: 130, color: "#555" },
  valor: { flex: 1 },
  mono: { fontFamily: "Courier", fontSize: 8 },
  rodape: {
    position: "absolute",
    bottom: 28,
    left: 60,
    right: 60,
    fontSize: 7.5,
    color: "#666",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

function Linha({
  rotulo,
  valor,
  mono = false,
}: {
  rotulo: string;
  valor: string | null;
  mono?: boolean;
}) {
  if (!valor) return null;
  return (
    <View style={estilos.linha} wrap={false}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <Text style={mono ? [estilos.valor, estilos.mono] : estilos.valor}>
        {valor}
      </Text>
    </View>
  );
}

function Trechos({ bloco }: { bloco: Bloco }) {
  return (
    <>
      {bloco.trechos.map((t, i) => (
        <Text key={i} style={t.negrito ? estilos.negrito : undefined}>
          {t.texto}
        </Text>
      ))}
    </>
  );
}

const dataHora = (iso: string) =>
  `${new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso))} (horário de Brasília) · ${iso}`;

export interface DadosPdf {
  titulo: string;
  numero: string;
  blocos: Bloco[];
  hashTexto: string;
  aceite: RegistroAceite;
  envio: RegistroEnvio | null;
  assinadoEm: string;
  urlVerificacao: string;
}

function ContratoPdf(d: DadosPdf) {
  const a = d.aceite;
  return (
    <Document
      title={d.titulo}
      author={a.nome}
      subject={`Contrato nº ${d.numero} assinado eletronicamente`}
      creator="victormts.dev"
      producer="victormts.dev"
      language="pt-BR"
    >
      <Page size="A4" style={estilos.pagina}>
        {d.blocos.map((b, i) => {
          const chave = `${b.tipo}-${i}`;
          if (b.tipo === "titulo")
            return (
              <Text key={chave} style={estilos.titulo}>
                <Trechos bloco={b} />
              </Text>
            );
          if (b.tipo === "secao")
            return (
              <Text key={chave} style={estilos.secao} minPresenceAhead={40}>
                <Trechos bloco={b} />
              </Text>
            );
          if (b.tipo === "item")
            return (
              <View key={chave} style={estilos.item} wrap={false}>
                <Text style={estilos.marcador}>•</Text>
                <Text style={{ flex: 1 }}>
                  <Trechos bloco={b} />
                </Text>
              </View>
            );
          return (
            <Text key={chave} style={estilos.paragrafo}>
              <Trechos bloco={b} />
            </Text>
          );
        })}

        <View style={estilos.registro} wrap={false}>
          <Text style={estilos.registroTitulo}>
            Registro de assinatura eletrônica
          </Text>
          <Text style={{ marginBottom: 6 }}>
            Assinado eletronicamente por aceite com código de confirmação
            enviado ao e-mail do CONTRATANTE (MP nº 2.200-2/2001, art. 10, §
            2º).
          </Text>
          <Linha rotulo="Contratante" valor={a.nome} />
          <Linha rotulo="Documento" valor={a.documento} />
          <Linha rotulo="E-mail verificado" valor={a.email} />
          <Linha rotulo="Assinado em" valor={dataHora(d.assinadoEm)} />
          <Linha
            rotulo="Código enviado em"
            valor={dataHora(a.codigoEnviadoEm)}
          />
          <Linha
            rotulo="Código confirmado em"
            valor={dataHora(a.codigoConfirmadoEm)}
          />
          <Linha rotulo="IP" valor={a.ip} />
          <Linha
            rotulo="Local aproximado (IP)"
            valor={
              [a.cidadeIp, a.regiaoIp, a.paisIp].filter(Boolean).join(", ") ||
              null
            }
          />
          <Linha rotulo="Navegador" valor={a.userAgent} />
          <Linha
            rotulo="Fuso / hora do aparelho"
            valor={
              [a.fusoNavegador, a.horaNavegador].filter(Boolean).join(" · ") ||
              null
            }
          />
          <Linha rotulo="Declaração aceita" valor={a.consentimento} />
          {d.envio ? (
            // Quem enviou e de onde fica só no banco: o documento do cliente mostra só quando
            <Linha
              rotulo="Enviado pela CONTRATADA"
              valor={dataHora(d.envio.enviadoEm)}
            />
          ) : null}
          <Linha rotulo="Versão do modelo" valor={a.modeloVersao} />
          <Linha rotulo="SHA-256 do texto" valor={d.hashTexto} mono />
          <Linha rotulo="Verificação" valor={d.urlVerificacao} />
        </View>

        <View style={estilos.rodape} fixed>
          <Text>
            Contrato nº {d.numero} · SHA-256 {d.hashTexto.slice(0, 16)}…
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function gerarPdfContrato(d: DadosPdf): Promise<Buffer> {
  return renderToBuffer(<ContratoPdf {...d} />);
}
