import { createAuthClient } from "better-auth/react";

// Sem baseURL: o cliente usa o mesmo domínio da página (localhost ou victormts.dev)
export const authClient = createAuthClient();
