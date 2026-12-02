import { ArrowUpRight, MoveRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { secondaryButton, sectionClass } from "./styles";

export async function ServicesCase() {
  const t = await getTranslations("Services.case");

  return (
    <section id="caso" className={cn(sectionClass, "md:min-h-0 md:py-20")}>
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-14">
        <div className="group relative aspect-[4/3] overflow-hidden rounded-sm md:col-span-7">
          <Image
            src="/images/doutores-banner.webp"
            alt={t("alt")}
            fill
            sizes="(min-width: 768px) 58vw, 100vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex flex-col gap-6 md:col-span-5">
          <H2>
            {t("title")}{" "}
            <span className="italic text-muted-foreground">{t("titleHighlight")}</span>
          </H2>
          <p className="max-w-md text-body-md text-muted-foreground text-pretty">
            {t("body")}
          </p>
          <a
            href="https://doutorespalhacos.com/"
            target="_blank"
            rel="noopener noreferrer"
            className={`${secondaryButton} self-start`}
          >
            {t("cta")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
          <Link
            href={{ pathname: "/", hash: "work" }}
            className="group/link inline-flex w-fit items-center gap-2 text-label-md text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {t("others")}
            <MoveRight className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
