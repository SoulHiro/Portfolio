import { ArrowRight, Download } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton, secondaryButton } from "@/lib/buttons";
import { socialLinks } from "@/lib/social-links";

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

// Posição de cada desenho, em % do quadro. Juntos sugerem um rosto sem desenhá-lo
const pieces = [
  { src: "/hat.svg", w: 591, h: 343, at: "top-0 left-0 w-full" },
  { src: "/monoculos.svg", w: 85, h: 205, at: "top-[39%] left-[58%] w-[21%]" },
  { src: "/moustache.svg", w: 800, h: 200, at: "top-[60%] left-[14%] w-[72%]" },
  { src: "/tie.svg", w: 300, h: 180, at: "top-[79%] left-[30%] w-[40%]" },
];

function Gentleman() {
  return (
    <div
      aria-hidden="true"
      style={delay(1)}
      className="group relative aspect-[4/5] w-40 shrink-0 md:w-56 lg:mr-8 lg:w-72"
    >
      {pieces.map((piece, i) => (
        <Image
          key={piece.src}
          src={piece.src}
          alt=""
          width={piece.w}
          height={piece.h}
          unoptimized
          priority
          className={`absolute h-auto transition-transform duration-500 ease-out ${piece.at} ${
            i === 0
              ? "group-hover:-translate-y-4 group-hover:-rotate-6"
              : "group-hover:translate-y-0.5"
          }`}
        />
      ))}
    </div>
  );
}

export async function HomeHero() {
  const t = await getTranslations("Home");

  return (
    <section className="enter flex flex-col-reverse items-start gap-8 pt-8 md:flex-row md:items-center md:justify-between lg:pt-10">
      <div className="flex max-w-2xl flex-col gap-6" style={delay(0)}>
        <h1 className="font-display text-display-sm tracking-tight text-balance">
          {t.rich("title", {
            nb: (text) => <span className="whitespace-nowrap">{text}</span>,
          })}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </h1>
        <p className="max-w-[56ch] text-body-lg text-muted-foreground text-pretty">
          {t("bio")}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex flex-wrap gap-2">
            <Link href="/projetos" className={primaryButton}>
              {t("ctaProjects")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a href="/cv.pdf" download className={secondaryButton}>
              {t("ctaCv")}
              <Download className="size-4" aria-hidden="true" />
            </a>
          </div>
          <ul className="flex gap-2">
            {socialLinks.map(({ href, icon: Icon, label }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="press flex size-11 items-center justify-center rounded-full border border-foreground/20 bg-surface hover:border-foreground/50 hover:bg-foreground/10"
                >
                  <Icon className="size-5" stroke={1.6} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Gentleman />
    </section>
  );
}
