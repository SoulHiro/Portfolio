import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton, secondaryButton } from "@/lib/buttons";
import { pageMetadata } from "@/lib/page-metadata";
import { CenterCafeIntro } from "./_components/center-cafe-intro";
import { RepoList } from "./_components/repo-list";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Projects.meta" });
  return pageMetadata({
    href: "/projetos",
    locale,
    title: t("title"),
    description: t("description"),
  });
}

const others = [
  {
    key: "diniz",
    name: "Diniz Gourmet",
    tech: "Next.js, Express, Socket.io, PostgreSQL",
    live: "https://dinizgourmet.vercel.app/",
    code: "https://github.com/SoulHiro/DinizGourmet",
  },
  {
    key: "campomind",
    name: "CampoMind",
    tech: "Next.js, Drizzle, Better Auth",
    live: "https://campo-mind.vercel.app/",
    code: null,
  },
  {
    key: "edtech",
    name: "EdTech",
    tech: "HTML, CSS, JavaScript",
    live: "https://soulhiro.github.io/EdTech-Frontend/",
    code: "https://github.com/SoulHiro/EdTech-Frontend",
  },
] as const;

const featuredCard = "flex flex-col gap-4 rounded-3xl p-3";

export default async function ProjectsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Projects");

  return (
    <div className="flex flex-col gap-6 pt-8 pb-16 lg:pt-12">
      <h1 className="sr-only">
        {t("title")} {t("titleHighlight")}
      </h1>

      <CenterCafeIntro as="h2">
        <Link href="/projetos/center-cafe" className={primaryButton}>
          {t("centercafe.open")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CenterCafeIntro>

      <div className="grid gap-4 pt-10 md:grid-cols-2">
        <article className={`${featuredCard} bg-surface-strong`}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
            <Image
              src="/projetos/capas/doutores.webp"
              alt={t("doutores.alt")}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <h2 className="px-3 pt-2 font-display text-h3 tracking-tight">
            Doutores Palhaços
          </h2>
          <p className="px-3 text-body-md text-muted-foreground text-pretty">
            {t("doutores.summary")}
          </p>
          <p className="px-3 text-label-md">
            Next.js, TypeScript, GSAP, Resend
          </p>
          <div className="mt-auto flex flex-wrap gap-3 px-3 pt-2 pb-3">
            <Link href="/projetos/doutores-palhacos" className={primaryButton}>
              {t("caseStudy")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="https://doutorespalhacos.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("live")}: Doutores Palhaços`}
              className={secondaryButton}
            >
              {t("live")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </article>

        <article className={`${featuredCard} bg-surface`}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
            <Image
              src="/projetos/capas/ambar.webp"
              alt={t("ambar.alt")}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-top"
            />
          </div>
          <h2 className="px-3 pt-2 font-display text-h3 tracking-tight">
            Âmbar
          </h2>
          <p className="px-3 text-body-md text-muted-foreground text-pretty">
            {t("ambar.summary")}
          </p>
          <p className="px-3 text-label-md">Next.js, Drizzle, PostgreSQL</p>
          <div className="mt-auto flex flex-wrap gap-3 px-3 pt-2 pb-3">
            <a
              href="https://ambar-ecommerce.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("live")}: Âmbar`}
              className={primaryButton}
            >
              {t("live")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/SoulHiro/AmbarCommerce"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("code")}: Âmbar`}
              className={secondaryButton}
            >
              {t("code")}
            </a>
          </div>
        </article>
      </div>

      <h2 className="pt-10 font-display text-h2 tracking-tight">
        {t("others")}
      </h2>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {others.map((project) => (
          <li
            key={project.key}
            // A home leva para #diniz
            id={project.key}
            className="flex scroll-mt-8 flex-col gap-3 rounded-3xl bg-surface p-3"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
              <Image
                src={`/projetos/capas/${project.key}.webp`}
                alt={t(`${project.key}.alt`)}
                fill
                sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover object-top"
              />
            </div>
            <h3 className="px-3 pt-2 font-display text-h4">{project.name}</h3>
            <p className="px-3 text-body-sm text-muted-foreground">
              {t(`${project.key}.summary`)}
            </p>
            <p className="px-3 text-label-md">{project.tech}</p>
            <div className="mt-auto flex flex-wrap gap-3 px-3 pt-2 pb-3">
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t("live")}: ${project.name}`}
                className={secondaryButton}
              >
                {t("live")}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
              {project.code && (
                <a
                  href={project.code}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t("code")}: ${project.name}`}
                  className={secondaryButton}
                >
                  {t("code")}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>

      <RepoList />
    </div>
  );
}
