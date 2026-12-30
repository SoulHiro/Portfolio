"use client";

import { Play, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Dialog as DialogPrimitive } from "radix-ui";
import { primaryButton } from "@/lib/buttons";

interface ProjectVideoProps {
  slug: "elo" | "tomo";
  name: string;
}

// O vídeo só é baixado quando a pessoa abre o diálogo: a página não carrega nada dele antes.
export function ProjectVideo({ slug, name }: ProjectVideoProps) {
  const t = useTranslations("Projects");
  const locale = useLocale();
  const language = locale === "en" ? "en" : "pt";
  const base = `/projetos/videos/${slug}-${language}`;

  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger
        className={primaryButton}
        aria-label={`${t("watch")}: ${name}`}
      >
        <Play className="size-4 fill-current" aria-hidden="true" />
        {t("watch")}
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none" />
        {/* A largura também respeita a altura da tela, para o vídeo caber inteiro num celular deitado */}
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex w-[min(calc(100vw-2rem),72rem,calc((100svh-7rem)*16/9))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 text-white outline-none data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-4">
            <DialogPrimitive.Title className="font-display text-h3 tracking-tight">
              {name}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              className="press inline-flex size-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
              aria-label={t("close")}
            >
              <X className="size-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <DialogPrimitive.Description className="sr-only">
            {t(`${slug}.video`)}
          </DialogPrimitive.Description>
          <video
            className="aspect-video w-full rounded-2xl bg-black"
            src={`${base}.mp4`}
            poster={`${base}.webp`}
            aria-label={`${t("videoOf")} ${name}`}
            controls
            autoPlay
            playsInline
          >
            <track
              kind="captions"
              src={`/projetos/videos/musica-${language}.vtt`}
              srcLang={language === "en" ? "en" : "pt-BR"}
              label={language === "en" ? "English" : "Português"}
            />
          </video>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
