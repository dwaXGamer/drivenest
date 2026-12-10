import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { headers } from "next/headers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FooterGate } from "@/components/FooterGate";
import { SITE } from "@/lib/site";
import "./globals.css";

const head = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-head-face", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

const base = (process.env.SITE_URL || "http://localhost:3400").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: `${SITE.long} | ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.long, locale: "en_ZW", images: [{ url: "/brand/og.webp", width: 1200, height: 630, alt: SITE.long }] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#1b1f26", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, which the CSP nonce needs.
  await headers();
  return (
    <html lang="en-ZW" className={`${head.variable} ${body.variable}`}>
      <body>
        <Header />
        <main id="main">{children}</main>
        <FooterGate><Footer /></FooterGate>
      </body>
    </html>
  );
}
