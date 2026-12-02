import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { caseSection } from "./styles";

interface Step {
  name: string;
  body: string;
}

export async function CaseProcess() {
  const t = await getTranslations("CaseDoutores.process");
  const steps = t.raw("steps") as Step[];

  return (
    <section id="processo" className={caseSection}>
      <H2 className="mb-12 md:mb-16">
        {t("title")}{" "}
        <span className="italic text-muted-foreground">
          {t("titleHighlight")}
        </span>
      </H2>

      <ol className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li
            key={step.name}
            className="flex flex-col gap-3 border-t border-foreground/20 pt-5"
          >
            <span className="font-mono text-label-xs tracking-widest text-muted-foreground/70 tabular-nums">
              /0{index + 1}
            </span>
            <h3 className="font-display text-h4 italic tracking-tight">
              {step.name}
            </h3>
            <p className="text-body-sm text-muted-foreground text-pretty">
              {step.body}
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-16 grid grid-cols-1 gap-5 rounded-sm border border-border/60 bg-foreground/[0.02] p-6 md:mt-20 md:grid-cols-12 md:gap-14 md:p-10">
        <h3 className="font-display text-h3 italic tracking-tight md:col-span-4">
          {t("storyTitle")}
        </h3>
        <p className="text-body-md text-muted-foreground text-pretty md:col-span-8">
          {t("story")}
        </p>
      </div>
    </section>
  );
}
