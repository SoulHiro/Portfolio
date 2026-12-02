import { Toaster } from "sonner";

// Página do cliente: avisos (código enviado, erro) em tema claro, como o documento
export default function ContratoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <Toaster theme="light" position="bottom-center" richColors />
    </>
  );
}
