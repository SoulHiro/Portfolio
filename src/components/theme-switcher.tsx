"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

// Os dois ícones vão no HTML e o CSS mostra o certo: sem piscar nem esperar o JavaScript
export function ThemeSwitcher({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="press flex size-11 cursor-pointer items-center justify-center rounded-sm bg-foreground/10 text-foreground hover:bg-foreground/20 lg:size-12"
      aria-label={label}
    >
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}
