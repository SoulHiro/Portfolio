import { IconBrandWhatsapp } from "@tabler/icons-react";
import { MoveRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { whatsappUrl } from "@/lib/whatsapp";
import { primaryButton, secondaryButton } from "./styles";

// Os três desenhos dos serviços aparecem pequenos nos cantos, como os adereços do topo da home
const corners = [
  {
    src: "/servicos/loja.webp",
    w: 720,
    h: 669,
    className: "left-[2%] top-[18%] w-28 -rotate-6",
  },
  {
    src: "/servicos/relogio.webp",
    w: 720,
    h: 639,
    className: "right-[3%] top-[26%] w-32 rotate-6",
  },
  {
    src: "/servicos/chave.webp",
    w: 720,
    h: 581,
    className: "bottom-[14%] left-[10%] w-24 rotate-12",
  },
] as const;

export async function ServicesHero() {
  const t = await getTranslations("Services");
  const whatsapp = whatsappUrl(t("whatsappMessage"));

  return (
    <section
      id="topo"
      className="relative flex min-h-svh flex-col items-center justify-center py-28 text-center"
    >
      {corners.map((c) => (
        <Image
          key={c.src}
          src={c.src}
          alt=""
          aria-hidden="true"
          width={c.w}
          height={c.h}
          sizes="128px"
          className={`pointer-events-none absolute hidden h-auto opacity-35 lg:block ${c.className}`}
        />
      ))}

      <div className="enter relative flex max-w-4xl flex-col items-center gap-8">
        <h1
          style={{ "--i": 0 } as React.CSSProperties}
          className="font-display text-display-md tracking-tight text-balance max-sm:leading-[1.14]"
        >
          {t("hero.titleStart")}{" "}
          <span className="relative inline-block italic text-muted-foreground">
            {t("hero.titleHighlight")}
            {/* Traço de giz de verdade (imagem), revelado da esquerda para a direita na entrada */}
            <Image
              src="/servicos/traco-giz.webp"
              alt=""
              aria-hidden="true"
              width={900}
              height={53}
              sizes="(min-width: 768px) 24rem, 60vw"
              priority
              className="chalk-underline pointer-events-none absolute -bottom-3 left-[-2%] h-auto w-[104%] max-w-none opacity-80"
            />
          </span>{" "}
          {t("hero.titleEnd")}
        </h1>

        <p
          style={{ "--i": 1 } as React.CSSProperties}
          className="max-w-[38ch] text-body-lg font-light text-muted-foreground text-pretty"
        >
          {t("hero.subtitle")}
        </p>

        <p
          style={{ "--i": 2 } as React.CSSProperties}
          className="font-mono text-label-sm tracking-wide text-muted-foreground/80 text-balance"
        >
          {/* No celular cada fato fica na própria linha, sem o "·" abrindo a segunda */}
          {t("hero.fact")
            .split(" · ")
            .map((part, i) => (
              <span key={part}>
                {i > 0 && (
                  <span aria-hidden="true" className="hidden sm:inline">
                    {" · "}
                  </span>
                )}
                <span className="block sm:inline">{part}</span>
              </span>
            ))}
        </p>

        <div
          style={{ "--i": 3 } as React.CSSProperties}
          className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <a href="#pedido" className={primaryButton}>
            {t("hero.primary")}
            <MoveRight className="size-4" aria-hidden="true" />
          </a>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              <IconBrandWhatsapp
                className="size-4"
                stroke={1.5}
                aria-hidden="true"
              />
              {t("hero.whatsapp")}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
