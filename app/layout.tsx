import type { Metadata } from "next";
import { Noto_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Header } from "@/components/Header";

const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Компьютерын сүлжээний улсын XIV олимпиад — Бүртгэл",
  description:
    "Сүлжээ, кибер аюулгүй байдлын чиглэлээр зохион байгуулагдах улсын олимпиадын онлайн бүртгэл.",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mn" className={`${noto.variable} h-full `}>
      <body className="min-h-full flex flex-col font-sans text-slate-900">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white/80 py-6 text-center text-xs text-slate-500">
            <p>
              Лавлах:{" "}
              <a href="tel:99062394" className="text-slate-700 underline">
                99062394
              </a>
              ,{" "}
              <a href="tel:99990399" className="text-slate-700 underline">
                99990399
              </a>
              {" · "}
              <a
                href="mailto:uyangaakh@must.edu.mn"
                className="text-slate-700 underline"
              >
                uyangaakh@must.edu.mn
              </a>
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
