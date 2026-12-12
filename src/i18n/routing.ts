import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "pt-br"],
  defaultLocale: "en",
  // A pasta interna usa o nome em português; o endereço público muda por idioma
  pathnames: {
    "/": "/",
    "/void": "/void",
    "/servicos": { en: "/services", "pt-br": "/servicos" },
    "/privacidade": { en: "/privacy", "pt-br": "/privacidade" },
    "/projetos": { en: "/projects", "pt-br": "/projetos" },
    "/contato": { en: "/contact", "pt-br": "/contato" },
    "/projetos/doutores-palhacos": {
      en: "/projects/doutores-palhacos",
      "pt-br": "/projetos/doutores-palhacos",
    },
  },
});

export type Locale = (typeof routing.locales)[number];
