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

export default async function ServicesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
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
