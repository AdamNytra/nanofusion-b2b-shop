import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Header from "@/components/Header";
import { CartProvider } from "@/components/cart";

export const metadata: Metadata = {
  title: "NANOfusion B2B | Technika a chemie na střechy, fasády a dlažby",
  description: "Velkoobchod pro firmy: vysokotlaké čističe, čerpadla, nanášení chemie, impregnace, barvy na střechy a příslušenství.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@700;800&family=Manrope:wght@400;500;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <CartProvider>
          <Suspense fallback={<div className="bg-ink h-[86px]" />}>
            <Header />
          </Suspense>
          <main className="flex-1">
            <Suspense fallback={<div className="mx-auto max-w-[1360px] px-6 py-10 text-muted">Načítám…</div>}>{children}</Suspense>
          </main>
          <footer className="no-print bg-ink text-white">
            <div className="h-1.5 bg-orange" />
            <div className="mx-auto max-w-[1360px] px-6 py-7 flex flex-wrap justify-between gap-4 text-[15px]">
              <span className="text-ondark-muted">Velkoobchod NANOfusion pro firmy</span>
              <span className="font-extrabold">+420 774 509 409 · nanofusion.cz</span>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
