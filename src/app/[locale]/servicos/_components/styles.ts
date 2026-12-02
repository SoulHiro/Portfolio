// Par de botões baseado nos do topo da home, mais alvo de 44px e resposta ao toque (.press).
// A home ainda usa a versão antiga (sem min-h-11 e sem .press): ver DESIGN.md, divergências.
export const primaryButton =
  "press inline-flex min-h-11 items-center justify-center gap-2.5 rounded-sm bg-foreground px-5 py-3 text-label-md font-medium text-background hover:bg-foreground/85";

export const secondaryButton =
  "press inline-flex min-h-11 items-center justify-center gap-2.5 rounded-sm border border-border px-5 py-3 text-label-md font-medium text-muted-foreground hover:border-foreground hover:text-foreground";

// Cada seção ocupa uma tela e tem a mesma folga em cima e embaixo
export const sectionClass =
  "flex min-h-svh scroll-mt-24 flex-col justify-center py-24 md:py-32";
