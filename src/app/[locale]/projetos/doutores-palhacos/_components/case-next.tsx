import { MoveRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { Link } from "@/i18n/navigation";
import { caseSection, primaryButton } from "./styles";

export async function CaseNext() {
  const t = await getTranslations("CaseDoutores");
  const items = t.raw("next.items") as string[];

  return (
    <>
      <section id="proximos-passos" className={caseSection}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
          <div className="flex flex-col gap-5 md:col-span-5">
            <H2>
              {t("next.title")}{" "}
              <span className="italic text-muted-foreground">
                {t("next.titleHighlight")}
              </span>
            </H2>
            <p className="max-w-sm text-body-md text-muted-foreground text-pretty">
              {t("next.body")}
            </p>
          </div>

          {/* Só o que ainda não existe: o ponto vazado marca "em construção" */}
          <ul className="flex flex-col self-end md:col-span-7">
            {items.map((item) => (
              <li
                key={item}
                className="flex items-center gap-4 border-b border-border/60 py-4 text-body-md first:border-t"
              >
                <span
                  className="size-2 shrink-0 rounded-full border border-muted-foreground"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="reveal flex flex-col items-center gap-8 border-t border-border/60 py-24 text-center md:py-32">
        <H2 className="max-w-2xl text-balance">{t("cta.title")}</H2>
        <Link href="/servicos" className={primaryButton}>
          {t("cta.button")}
          <MoveRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    </>
  );
}
