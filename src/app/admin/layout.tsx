import type { Metadata } from "next";
import { Toaster } from "sonner";

// O painel nunca aparece no Google
export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <Toaster theme="dark" position="bottom-right" />
    </>
  );
}
