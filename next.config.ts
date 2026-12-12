import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Só em desenvolvimento: longe do botão de tema, que fica no canto esquerdo
  devIndicators: { position: "bottom-right" },
  allowedDevOrigins: ["192.168.1.143"],
  // Gera o PDF do contrato no servidor; empacotar a biblioteca quebra as fontes embutidas
  serverExternalPackages: ["@react-pdf/renderer"],
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
