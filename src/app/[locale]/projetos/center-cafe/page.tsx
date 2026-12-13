import { ArrowUpRight, MoveLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { Link } from "@/i18n/navigation";
import { primaryButton, secondaryButton } from "@/lib/buttons";
import { pageMetadata } from "@/lib/page-metadata";

type Props = { params: Promise<{ locale: string }> };

interface Fact {
  label: string;
  value: string;
}

interface Item {
  name: string;
  body: string;
}

const INVITE = "https://discord.gg/wZCyuaXu43";
const section = "border-t border-border/60 py-16 md:py-24";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "CenterCafe.meta" });
  return pageMetadata({
    href: "/projetos/center-cafe",
    locale,
    title: t("title"),
    description: t("description"),
  });
}

function ItemList({ items }: { items: Item[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 md:col-span-8">
      {items.map((item) => (
        <div
          key={item.name}
          className="flex flex-col gap-2 border-t border-border/60 pt-5"
        >
          <dt className="text-label-md">{item.name}</dt>
          <dd className="text-body-sm text-muted-foreground text-pretty">
            {item.body}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default async function CenterCafePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("CenterCafe");
  const facts = t.raw("facts") as Fact[];
  const includes = t.raw("support.includes") as string[];

  const heading = (key: "bot" | "decisions" | "support") => (
    <H2>
      {t(`${key}.title`)}{" "}
      <span className="italic text-muted-foreground">
        {t(`${key}.titleHighlight`)}
      </span>
    </H2>
  );

  return (
    <article className="pt-8 lg:pt-12">
      <header className="flex flex-col gap-10 pb-16 md:pb-20">
        <Link
          href="/projetos"
          className="inline-flex min-h-11 w-fit items-center gap-2 text-label-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <MoveLeft className="size-3.5" aria-hidden="true" />
          {t("back")}
        </Link>

        <div className="grid items-center gap-10 md:grid-cols-12">
          <div className="flex flex-col gap-5 md:col-span-7">
            <p className="text-label-md text-muted-foreground">{t("kicker")}</p>
            <h1 className="font-display text-display-md tracking-tight text-balance">
              {t("title")}{" "}
              <span className="italic text-muted-foreground">
                {t("titleHighlight")}
              </span>
            </h1>
            <p className="max-w-[60ch] text-body-lg font-light text-muted-foreground text-pretty">
              {t("summary")}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={INVITE}
                target="_blank"
                rel="noopener noreferrer"
                className={primaryButton}
              >
                {t("join")}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
              <a href="#apoio" className={secondaryButton}>
                {t("supportLink")}
              </a>
            </div>
          </div>
          <div className="relative aspect-square overflow-hidden rounded-3xl md:col-span-5">
            <Image
              src="/projetos/capas/center-cafe.webp"
              alt={t("alt")}
              fill
              priority
              sizes="(min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-5 border-t border-border/60 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col gap-1">
              <dt className="text-label-sm text-muted-foreground">
                {fact.label}
              </dt>
              <dd className="text-body-sm text-pretty">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className={section}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-4">{heading("bot")}</div>
          <ItemList items={t.raw("bot.items") as Item[]} />
        </div>
      </section>

      <section className={section}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-4">{heading("decisions")}</div>
          <ItemList items={t.raw("decisions.items") as Item[]} />
        </div>
      </section>

      {/* Preço, cobrança e cancelamento: o AbacatePay confere esta página. Valores iguais aos de server/support.ts, no repo do bot */}
      <section id="apoio" className={`${section} scroll-mt-8`}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
          <div className="flex flex-col gap-6 md:col-span-4">
            {heading("support")}
            <p className="text-body-md text-muted-foreground text-pretty">
              {t("support.body")}
            </p>
            <div className="flex flex-col gap-4 rounded-3xl bg-surface-strong p-6">
              <p className="text-label-md text-muted-foreground">
                {t("support.soon")}
              </p>
              <p className="font-display text-h2 tracking-tight">
                {t("support.price")}{" "}
                <span className="text-h4 italic text-muted-foreground">
                  {t("support.period")}
                </span>
              </p>
              <h3 className="text-label-md">{t("support.includesTitle")}</h3>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-body-sm text-muted-foreground">
                {includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col gap-6 md:col-span-8">
            <h3 className="font-display text-h4">{t("support.rulesTitle")}</h3>
            <ItemList items={t.raw("support.rules") as Item[]} />
            <p className="text-body-sm text-muted-foreground">
              {t("support.company")}
            </p>
          </div>
        </div>
      </section>

      <section className="flex flex-col items-center gap-8 border-t border-border/60 py-20 text-center md:py-28">
        <H2 className="text-balance">{t("cta.title")}</H2>
        <a
          href={INVITE}
          target="_blank"
          rel="noopener noreferrer"
          className={primaryButton}
        >
          {t("cta.button")}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </section>
    </article>
  );
}
