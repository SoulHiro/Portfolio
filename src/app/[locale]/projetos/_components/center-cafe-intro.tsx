import Image from "next/image";
import { getTranslations } from "next-intl/server";

interface Fact {
  label: string;
  value: string;
}

interface CenterCafeIntroProps {
  /** h1 na página do projeto, h2 na lista de projetos. */
  as: "h1" | "h2";
  /** Botões: cada página leva a um lugar diferente. */
  children: React.ReactNode;
}

// Apresentação do Center Café: abre a página de projetos e a página própria dele
export async function CenterCafeIntro({
  as: Heading,
  children,
}: CenterCafeIntroProps) {
  const t = await getTranslations("CenterCafe");
  const facts = t.raw("facts") as Fact[];

  return (
    <div className="enter flex flex-col gap-10">
      <div className="grid items-center gap-10 md:grid-cols-12">
        <div className="flex flex-col gap-5 md:col-span-7">
          <p className="text-label-md text-muted-foreground">{t("kicker")}</p>
          <Heading className="font-display text-display-md tracking-tight text-balance">
            {t("title")}{" "}
            <span className="italic text-muted-foreground">
              {t("titleHighlight")}
            </span>
          </Heading>
          <p className="max-w-[60ch] text-body-lg font-light text-muted-foreground text-pretty">
            {t("summary")}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">{children}</div>
        </div>
        <div className="lift-media relative aspect-square overflow-hidden rounded-3xl md:col-span-5">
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
    </div>
  );
}
