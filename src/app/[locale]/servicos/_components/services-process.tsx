"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { H2 } from "@/components/ui/typography";

const STEPS = ["request", "call", "proposal", "build", "launch"] as const;

export function ServicesProcess() {
  const t = useTranslations("Services.process");
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const fills = root.querySelectorAll<HTMLElement>("[data-fill]");
    const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));

    // Sem movimento: a linha já aparece cheia e todas as etapas acesas
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fills.forEach((el) => {
        el.style.transform = "none";
      });
      steps.forEach((el) => {
        el.dataset.active = "true";
      });
      return;
    }

    let cancelled = false;
    let revert: (() => void) | undefined;

    const init = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: root,
          start: "top 65%",
          end: "bottom 75%",
          scrub: 0.4,
          onUpdate: (self) => {
            const p = self.progress;
            // Escreve direto no transform de cada linha (não numa variável CSS herdada)
            fills.forEach((el) => {
              el.style.transform =
                el.dataset.fill === "y" ? `scaleY(${p})` : `scaleX(${p})`;
            });
            steps.forEach((el, i) => {
              el.dataset.active = String(p >= i / (steps.length - 1) - 0.02);
            });
          },
        });
      }, root);
      revert = () => ctx.revert();
    };

    init();
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      id="como-funciona"
      className="flex scroll-mt-24 flex-col justify-center pt-16 pb-12 md:pt-20 md:pb-12"
    >
      <div className="mb-14 flex flex-col gap-4 md:mb-20">
        <H2>
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </H2>
        <p className="max-w-md text-body-md text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <div className="relative">
        {/* Trilho horizontal (desktop) e vertical (celular), com o preenchimento por cima */}
        {/* Do centro da bolinha 01 ao centro da 05: 5 colunas com 4 vãos de 1.5rem */}
        <div
          aria-hidden="true"
          className="absolute top-[7px] right-[calc((100%-6rem)/5-7px)] left-[7px] hidden h-px bg-border md:block"
        >
          {/* O estado inicial vai no transform (e não na classe scale-x-0 do Tailwind v4,
              que usa a propriedade `scale` e não seria sobrescrita pelo GSAP) */}
          <div
            data-fill="x"
            className="h-full origin-left bg-foreground"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute top-2 bottom-8 left-[7px] w-px bg-border md:hidden"
        >
          <div
            data-fill="y"
            className="h-full w-full origin-top bg-foreground"
            style={{ transform: "scaleY(0)" }}
          />
        </div>

        <ol className="relative grid grid-cols-1 gap-10 md:grid-cols-5 md:gap-6">
          {STEPS.map((step, i) => (
            <li
              key={step}
              data-step=""
              data-active="false"
              className="group/step flex gap-5 md:flex-col md:gap-6"
            >
              <span
                aria-hidden="true"
                className="relative z-10 mt-0.5 size-[15px] shrink-0 rounded-full border border-border bg-background transition-[background-color,border-color] duration-300 group-data-[active=true]/step:border-foreground group-data-[active=true]/step:bg-foreground md:mt-0"
              />
              <div className="flex flex-col gap-2">
                <span className="font-mono text-label-xs tracking-widest text-muted-foreground/70">
                  0{i + 1}
                </span>
                <h3 className="font-display text-h4 italic tracking-tight">
                  {t(`steps.${step}.name`)}
                </h3>
                <p className="max-w-[28ch] text-body-sm text-muted-foreground text-pretty">
                  {t(`steps.${step}.body`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
