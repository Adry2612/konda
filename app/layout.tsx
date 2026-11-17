import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { AuthTabBridge } from "@/components/app-shell/auth-tab-bridge";
import { HydrationMarker } from "@/components/app-shell/hydration-marker";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "Konda",
    template: "%s · Konda",
  },
  description:
    "Sistema operativo culinario personal: convierte vídeos en recetas y decide qué cocinar con lo que tienes.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas font-sans text-ink">
        <NextIntlClientProvider messages={messages}>
          <HydrationMarker />
          <AuthTabBridge />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
