import { Download, MoveRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton, secondaryButton } from "@/lib/buttons";

// Seção para recrutadores de vagas de IA: o que já está pronto, a base e o que
// ainda é estudo ficam em blocos separados, para nada em estudo parecer pronto
export async function AiSection() {
  const t = await getTranslations("AI");
  const built = t.raw("built.items") as string[];
  const base = t.raw("base.items") as string[];
  const studying = t.raw("studying.items") as string[];

  return (
    <section
      id="ai"
      aria-labelledby="ai-title"
      className="relative py-16 md:py-28"
    >
      <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-14">
        {/* Coluna da esquerda: título, contexto e disponibilidade */}
        <div
          data-reveal
          className="flex flex-col gap-6 md:sticky md:top-32 md:col-span-4 md:self-start"
        >
          <span className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
            {t("label")}
          </span>
          <h2
            id="ai-title"
            className="font-display text-display-sm tracking-tight leading-tight"
          >
            {t("title")}{" "}
            <span className="italic text-muted-foreground">
              {t("titleHighlight")}
            </span>
          </h2>
          <p className="max-w-xs text-body-md text-muted-foreground text-pretty">
            {t("intro")}
          </p>

          <div className="mt-2 flex flex-col gap-3 border-t border-border/60 pt-6">
            <h3 className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
              {t("open.title")}
            </h3>
            <p className="font-display text-h4 italic leading-tight tracking-tight">
              {t("open.body")}
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                href={{ pathname: "/", hash: "contact" }}
                className={primaryButton}
              >
                {t("open.cta")}
                <MoveRight className="size-4" aria-hidden="true" />
              </Link>
              <a href="/cv.pdf" download className={secondaryButton}>
                {t("open.cv")}
                <Download className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Coluna da direita: pronto, base e estudo */}
        <div className="flex flex-col gap-14 md:col-span-8">
          <article data-reveal className="flex flex-col gap-3">
            <h3 className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
              {t("built.title")}
            </h3>
            <p className="font-display text-h2 italic leading-tight tracking-tight">
              {t("built.name")}
            </p>
            <p className="max-w-prose text-body-md text-muted-foreground text-pretty">
              {t("built.context")}
            </p>
            <ul className="mt-3 flex flex-col">
              {built.map((item) => (
                <li
                  key={item}
                  className="border-t border-border/60 py-4 text-body-md text-foreground/90 text-pretty last:border-b"
                >
                  {item}
                </li>
              ))}
            </ul>
          </article>

          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 sm:gap-10">
            <div data-reveal className="flex flex-col gap-5">
              <h3 className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
                {t("base.title")}
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {base.map((item) => (
                  <li
                    key={item}
                    className="border border-border/60 px-2.5 py-1.5 font-mono text-label-xs text-muted-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div data-reveal className="flex flex-col gap-5">
              <h3 className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground">
                {t("studying.title")}
              </h3>
              {/* Tracejado = em estudo, diferente da borda contínua do que já uso */}
              <ul className="flex flex-wrap gap-1.5">
                {studying.map((item) => (
                  <li
                    key={item}
                    className="border border-dashed border-border px-2.5 py-1.5 font-mono text-label-xs text-muted-foreground/80"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
