import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { ServicesCare } from "./_components/services-care";
import { ServicesCase } from "./_components/services-case";
import { ServicesFaq } from "./_components/services-faq";
import { ServicesHero } from "./_components/services-hero";
import { ServicesOffer } from "./_components/services-offer";
import { ServicesOrder } from "./_components/services-order";
import { ServicesProcess } from "./_components/services-process";

type Props = { params: Promise<{ locale: string }> };

const BASE_URL = "https://www.victormts.dev";

function urlFor(locale: Locale) {
  return `${BASE_URL}${getPathname({ locale, href: "/servicos" })}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Services.meta" });

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: urlFor(locale as Locale),
      languages: {
        en: urlFor("en"),
        "pt-BR": urlFor("pt-br"),
        "x-default": urlFor("en"),
      },
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: urlFor(locale as Locale),
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Preço mínimo de cada serviço, em números, para os dados estruturados (os textos ficam nas traduções)
const PRICES = {
  "pt-br": {
    currency: "BRL",
    sites: 1200,
    systems: 4000,
    automations: 800,
    care: 150,
  },
  en: {
    currency: "USD",
    sites: 400,
    systems: 1200,
    automations: 250,
    care: 40,
  },
} as const;

export default async function ServicesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Services" });
  const price = PRICES[locale as Locale] ?? PRICES["pt-br"];

  // Diz ao Google que esta página vende serviços, e a partir de quanto
  const offer = (name: string, minPrice: number, unitText?: string) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name },
    priceSpecification: {
      "@type": "PriceSpecification",
      minPrice,
      priceCurrency: price.currency,
      ...(unitText ? { unitText } : {}),
    },
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Victor M. Santos",
    url: urlFor(locale as Locale),
    image: `${BASE_URL}/og.webp`,
    email: "contato@victormts.dev",
    areaServed: locale === "en" ? "Worldwide" : "BR",
    description: t("meta.description"),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: t("meta.title"),
      itemListElement: [
        offer(t("offer.items.sites.name"), price.sites),
        offer(t("offer.items.systems.name"), price.systems),
        offer(t("offer.items.automations.name"), price.automations),
        offer(
          locale === "en" ? "Maintenance" : "Manutenção",
          price.care,
          "MON",
        ),
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Seguro: o JSON é montado aqui, sem nada digitado por visitantes
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ServicesHero />
      <ServicesOffer />
      <ServicesProcess />
      <ServicesCase />
      <ServicesCare />
      <ServicesFaq />
      <ServicesOrder />
    </>
  );
}
