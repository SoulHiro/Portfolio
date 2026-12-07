import type { Metadata } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Noto_Sans_KR,
  Outfit,
} from "next/font/google";
import { getLocale } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400"],
});

const notoSansKR = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Victor M. Santos",
  description: "Full-stack developer and Junior AI Engineer.",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://www.victormts.dev/#person",
      name: "Victor M. Santos",
      url: "https://www.victormts.dev",
      jobTitle: "Full-stack Developer & AI Engineer",
      description:
        "Full-stack developer and Junior AI Engineer based in Brazil. Integrates LLMs into products with tool use and an MCP server, and builds websites for businesses.",
      knowsAbout: [
        "AI Engineering",
        "Large Language Models",
        "Model Context Protocol",
        "Next.js",
        "TypeScript",
        "React",
        "Node.js",
        "PostgreSQL",
        "Python",
      ],
      sameAs: [
        "https://github.com/SoulHiro",
        "https://www.linkedin.com/in/victormts",
        "https://twitter.com/victormts_dev",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.victormts.dev/#website",
      url: "https://www.victormts.dev",
      name: "Victor M. Santos",
      description:
        "Portfolio of Victor M. Santos — full-stack developer and AI Engineer.",
      author: { "@id": "https://www.victormts.dev/#person" },
      inLanguage: ["pt-BR", "en"],
    },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let locale = "en";
  try {
    locale = await getLocale();
  } catch {
    // getLocale() fails outside the [locale] context (API routes, static files)
  }
  const lang = locale === "pt-br" ? "pt-BR" : locale;

  return (
    <html
      lang={lang}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${outfit.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${notoSansKR.variable} antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
