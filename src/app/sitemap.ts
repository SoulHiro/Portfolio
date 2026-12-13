import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const BASE_URL = "https://www.victormts.dev";

export const revalidate = 3600;

// Cada página entra uma vez por idioma, com o endereço traduzido (ex.: /pt-br/servicos e /en/services)
const PAGES = [
  { href: "/", priority: 1 },
  { href: "/projetos", priority: 0.9 },
  { href: "/servicos", priority: 0.8 },
  { href: "/contato", priority: 0.7 },
  { href: "/projetos/doutores-palhacos", priority: 0.8 },
  { href: "/projetos/center-cafe", priority: 0.7 },
  { href: "/privacidade", priority: 0.2 },
  { href: "/termos", priority: 0.2 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ href, priority }) =>
    routing.locales.map((locale) => ({
      url: `${BASE_URL}${getPathname({ locale, href })}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority,
    })),
  );
}
