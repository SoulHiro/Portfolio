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
    "/termos": { en: "/terms", "pt-br": "/termos" },
    "/projetos": { en: "/projects", "pt-br": "/projetos" },
    "/contato": { en: "/contact", "pt-br": "/contato" },
    "/projetos/doutores-palhacos": {
      en: "/projects/doutores-palhacos",
      "pt-br": "/projetos/doutores-palhacos",
    },
    "/projetos/center-cafe": {
      en: "/projects/center-cafe",
      "pt-br": "/projetos/center-cafe",
    },
  },
});

export type Locale = (typeof routing.locales)[number];
