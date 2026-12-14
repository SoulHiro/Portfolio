import { initBotId } from "botid/client/core";

// Toda rota que chama checkBotId() precisa estar aqui, senão o BotID trata
// qualquer visitante como robô. Server Action é enviada para o endereço da
// página: se o endereço de serviços mudar em i18n/routing.ts, mudar aqui também.
initBotId({
  protect: [
    { path: "/api/contact", method: "POST" },
    { path: "/en/services", method: "POST" },
    { path: "/pt-br/servicos", method: "POST" },
  ],
});
