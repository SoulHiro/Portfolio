import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { caseSection } from "./styles";

export async function CaseProblem() {
  const t = await getTranslations("CaseDoutores.problem");
  const items = t.raw("items") as string[];

  return (
    <section id="problema" className={caseSection}>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
        <div className="flex flex-col gap-5 md:col-span-5">
          <H2>
            {t("title")}{" "}
            <span className="italic text-muted-foreground">
              {t("titleHighlight")}
            </span>
          </H2>
          <p className="max-w-md text-body-md text-muted-foreground text-pretty">
            {t("body")}
          </p>
        </div>

        <div className="flex flex-col gap-10 md:col-span-7">
          <ol className="flex flex-col">
            {items.map((item, index) => (
              <li
                key={item}
                className="flex gap-5 border-b border-border/60 py-4 text-body-md first:border-t"
              >
                <span className="font-mono text-label-xs tracking-widest text-muted-foreground/70 pt-1 tabular-nums">
                  /0{index + 1}
                </span>
                <span className="text-pretty">{item}</span>
              </li>
            ))}
          </ol>
          <p className="font-display text-h4 italic leading-snug text-pretty">
            {t("goal")}
          </p>
        </div>
      </div>
    </section>
  );
}
