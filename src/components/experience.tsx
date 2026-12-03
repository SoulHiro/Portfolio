import { ArrowUpRight, Download } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { secondaryButton } from "@/lib/buttons";

type Client = {
  name: string;
  period: string;
  desc: string;
  url?: string;
  cta?: string;
};

type Step = { year: string; text: string };

// Experiência profissional: uma função (freelancer) com os clientes dentro dela,
// e a trajetória de estudo separada, para não confundir anos de estudo com anos de trabalho
export async function Experience() {
  const t = await getTranslations("Experience");
  const clients = t.raw("clients") as Client[];
  const path = t.raw("path") as Step[];

  return (
    <section id="experience" className="relative py-16 md:py-28">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-14">
        {/* Coluna da esquerda: título, contexto e currículo */}
        <div
          data-reveal
          className="flex flex-col gap-6 md:sticky md:top-32 md:col-span-4 md:self-start"
        >
          <h2 className="font-display text-display-sm tracking-tight leading-tight">
            {t("title")}{" "}
            <span className="italic text-muted-foreground">
              {t("titleHighlight")}
            </span>
          </h2>
          <p className="max-w-xs text-body-md text-muted-foreground text-pretty">
            {t("intro")}
          </p>
          <a
            href="/cv.pdf"
            download
            className={`${secondaryButton} self-start`}
          >
            {t("cv")}
            <Download className="size-4" aria-hidden="true" />
          </a>
          <Image
            src="/pawn.svg"
            alt=""
            aria-hidden="true"
            width={175}
            height={307}
            className="float-anim-slow mt-6 hidden h-auto w-14 opacity-50 md:block"
          />
        </div>

        {/* Coluna da direita: a função e os clientes */}
        <div className="flex flex-col gap-14 md:col-span-8">
          <article data-reveal className="flex flex-col gap-3">
            <span className="font-mono text-label-xs tracking-widest text-muted-foreground">
              {t("role.period")}
            </span>
            <h3 className="font-display text-h2 italic leading-tight tracking-tight">
              {t("role.name")}
            </h3>
            <span className="font-mono text-label-xs tracking-wide text-muted-foreground/85">
              {t("role.field")}
            </span>
            <p className="max-w-prose text-body-md text-muted-foreground text-pretty">
              {t("role.desc")}
            </p>

            <h4 className="mt-6 font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
              {t("clientsTitle")}
            </h4>
            <ul className="flex flex-col">
              {clients.map((client) => (
                <li
                  key={client.name}
                  className="grid grid-cols-1 gap-1 border-t border-border/60 py-5 last:border-b sm:grid-cols-[1fr_auto] sm:gap-x-6"
                >
                  <p className="font-display text-h4 tracking-tight">
                    {client.name}
                  </p>
                  <span className="font-mono text-label-xs tracking-widest text-muted-foreground sm:text-right">
                    {client.period}
                  </span>
                  <p className="max-w-prose text-body-sm text-muted-foreground text-pretty sm:col-span-2">
                    {client.desc}
                  </p>
                  {client.url && (
                    <a
                      href={client.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/link mt-2 inline-flex min-h-11 w-fit items-center gap-1.5 text-label-md text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground sm:col-span-2"
                    >
                      {client.cta}
                      <ArrowUpRight
                        className="size-3.5 transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </article>

          {/* Trajetória: de onde veio, em uma linha por marco */}
          <div data-reveal className="flex flex-col gap-5">
            <h4 className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
              {t("pathTitle")}
            </h4>
            <ol className="grid grid-cols-1 gap-x-4 sm:grid-cols-5">
              {path.map((step) => (
                <li
                  key={step.year}
                  className="flex gap-4 border-t border-border/60 py-3 sm:flex-col sm:gap-1.5 sm:py-4"
                >
                  <span className="w-12 shrink-0 font-mono text-label-sm tabular-nums text-foreground/90">
                    {step.year}
                  </span>
                  <span className="text-body-sm text-muted-foreground text-pretty">
                    {step.text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
