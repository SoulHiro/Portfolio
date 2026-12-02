import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { caseSection } from "./styles";

const shots = [
  {
    key: "before",
    alt: "beforeAlt",
    src: "/projetos/doutores/antes.webp",
    w: 1306,
    h: 651,
  },
  {
    key: "after",
    alt: "afterAlt",
    src: "/projetos/doutores/depois.webp",
    w: 1306,
    h: 697,
  },
] as const;

export async function CaseCompare() {
  const t = await getTranslations("CaseDoutores.compare");

  return (
    <section id="antes-e-depois" className={caseSection}>
      <H2 className="mb-12 md:mb-16">
        {t("title")}{" "}
        <span className="italic text-muted-foreground">
          {t("titleHighlight")}
        </span>
      </H2>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-5">
        {shots.map((shot) => (
          <figure key={shot.key} className="flex flex-col gap-3">
            <figcaption className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase">
              {t(shot.key)}
            </figcaption>
            {/* Mesma proporção nas duas capturas, para a comparação ficar lado a lado sem saltos */}
            <div className="group relative aspect-[1306/680] overflow-hidden rounded-sm border border-border/60">
              <Image
                src={shot.src}
                alt={t(shot.alt)}
                width={shot.w}
                height={shot.h}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.02]"
              />
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
