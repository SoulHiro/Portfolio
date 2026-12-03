import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

// Prévia do link da vitrine (WhatsApp, LinkedIn, Google): título, preço mínimo e os desenhos
export const alt = "Victor M. Santos — sites, sistemas e automações";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// O gerador (satori) só lê TTF/OTF: sem User-Agent, o Google Fonts entrega TTF
async function loadFonts() {
  const css = await (
    await fetch(
      "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Outfit:wght@400",
    )
  ).text();
  // Cada bloco @font-face diz a família e o estilo: escolhe pelo que está declarado,
  // não pela ordem (o Google não garante a ordem dos blocos)
  const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(
    (m) => m[1] ?? "",
  );
  const urlOf = (family: string, style: string) => {
    const face = faces.find(
      (f) => f.includes(`'${family}'`) && f.includes(`font-style: ${style}`),
    );
    const url = face?.match(/src: url\(([^)]+)\)/)?.[1];
    if (!url) throw new Error(`Fonte não encontrada: ${family} ${style}`);
    return url;
  };
  const load = async (url: string) => (await fetch(url)).arrayBuffer();
  const [serif, serifItalic, outfit] = await Promise.all([
    load(urlOf("Instrument Serif", "normal")),
    load(urlOf("Instrument Serif", "italic")),
    load(urlOf("Outfit", "normal")),
  ]);
  return { serif, serifItalic, outfit };
}

async function drawing(name: string) {
  const file = await readFile(
    join(process.cwd(), "src/app/[locale]/servicos/_og", `${name}.png`),
  );
  return `data:image/png;base64,${file.toString("base64")}`;
}

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Services" });
  const [fonts, loja, relogio, chave] = await Promise.all([
    loadFonts(),
    drawing("loja"),
    drawing("relogio"),
    drawing("chave"),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#0a0a0a",
        color: "#f4f4f4",
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: "Outfit",
          fontSize: 22,
          letterSpacing: 6,
          textTransform: "uppercase",
          color: "#9a9a9a",
        }}
      >
        Victor M. Santos
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontFamily: "Instrument Serif",
              fontSize: 76,
              lineHeight: 1.02,
              letterSpacing: -1.5,
            }}
          >
            <span>{t("hero.titleStart")}&nbsp;</span>
            <span style={{ fontStyle: "italic", color: "#a8a8a8" }}>
              {t("hero.titleHighlight")}&nbsp;
            </span>
            <span>{t("hero.titleEnd")}</span>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontFamily: "Outfit",
              fontSize: 26,
              color: "#b5b5b5",
            }}
          >
            {t("hero.fact")}
          </div>
        </div>

        {/* O gerador (satori) desenha <img> puro: next/image não funciona aqui */}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
          <img src={loja} width={140} height={130} alt="" />
          <img src={relogio} width={124} height={110} alt="" />
          <img src={chave} width={110} height={89} alt="" />
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Instrument Serif",
          data: fonts.serif,
          style: "normal",
          weight: 400,
        },
        {
          name: "Instrument Serif",
          data: fonts.serifItalic,
          style: "italic",
          weight: 400,
        },
        { name: "Outfit", data: fonts.outfit, style: "normal", weight: 400 },
      ],
    },
  );
}
