import type { Metadata } from "next";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

const BASE_URL = "https://www.victormts.dev";

interface PageMetadata {
  href:
    | "/projetos"
    | "/contato"
    | "/projetos/center-cafe"
    | "/privacidade"
    | "/termos";
  locale: string;
  title: string;
  description: string;
}

// Título, endereço canônico e versões por idioma das páginas simples
export function pageMetadata({
  href,
  locale,
  title,
  description,
}: PageMetadata): Metadata {
  const url = (l: Locale) => `${BASE_URL}${getPathname({ locale: l, href })}`;

  return {
    title,
    description,
    alternates: {
      canonical: url(locale as Locale),
      languages: {
        en: url("en"),
        "pt-BR": url("pt-br"),
        "x-default": url("en"),
      },
    },
    openGraph: { title, description, url: url(locale as Locale) },
  };
}
