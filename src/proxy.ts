import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // O /admin (painel) fica fora das rotas por idioma
  matcher: [
    "/((?!_next|_vercel|admin|acompanhar|recibo|contrato|api|.*\\..*).*)",
  ],
};
