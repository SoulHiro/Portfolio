import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const card =
  "group press flex items-center gap-5 overflow-hidden rounded-3xl p-3 pr-6 hover:brightness-110";

// Dois projetos, visíveis sem rolar a página: é o que o recrutador procura primeiro
export async function HomeFeatured() {
  const t = await getTranslations("Home");
  const p = await getTranslations("Projects");

  const projects = [
    {
      href: { pathname: "/projetos", hash: "tinteiro" },
      name: "Tinteiro",
      kind: t("main"),
      summary: p("tinteiro.summary"),
      image: "/tinteiro.svg",
      drawing: true,
    },
    {
      href: "/projetos/doutores-palhacos",
      name: "Doutores Palhaços",
      kind: t("case"),
      summary: p("doutores.summary"),
      image: "/images/doutores-hero.webp",
      drawing: false,
    },
  ] as const;

  return (
    <section
      aria-label={t("featured")}
      className="grid grid-cols-1 gap-4 pt-10 lg:grid-cols-2"
    >
      {projects.map((project) => (
        <Link
          key={project.name}
          href={project.href}
          className={`${card} ${project.drawing ? "bg-surface-strong" : "bg-surface"}`}
        >
          <div
            className={`relative size-28 shrink-0 overflow-hidden rounded-2xl sm:size-36 ${project.drawing ? "noir-scene" : ""}`}
          >
            <Image
              src={project.image}
              alt=""
              fill
              priority
              unoptimized={project.drawing}
              sizes="144px"
              className={
                project.drawing
                  ? "chalk-redraw object-contain p-3"
                  : "object-cover"
              }
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-label-sm text-muted-foreground">
              {project.kind}
            </span>
            <h2 className="font-display text-h4 tracking-tight">
              {project.name}
            </h2>
            <p className="text-body-sm text-muted-foreground text-pretty">
              {project.summary}
            </p>
          </div>
          <ArrowRight
            className="ml-auto hidden size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground sm:block"
            aria-hidden="true"
          />
        </Link>
      ))}
    </section>
  );
}
