import type { Metadata, Viewport } from "next";
import { Rubik, Rubik_Mono_One } from "next/font/google";
import { siteConfig } from "@/config/site";
import { TextProvider } from "@/i18n/client";
import { LOCALES, directionOf } from "@/i18n/locales";
import { getReader, getText } from "@/i18n/server";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const rubik = Rubik({ subsets: ["latin"], variable: "--font-rubik" });
const rubikMono = Rubik_Mono_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-rubik-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getText();
  return {
    title: {
      default: `${siteConfig.name}: ${m.site.tagline}`,
      template: `%s | ${siteConfig.name}`,
    },
    description: m.site.description,
  };
}

export const viewport: Viewport = { themeColor: "#eceef0" };

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [{ locale, zone }, { m }] = await Promise.all([getReader(), getText()]);
  return (
    <html
      lang={LOCALES[locale].tag}
      dir={directionOf(locale)}
      className={`${rubik.variable} ${rubikMono.variable}`}
    >
      <body>
        <TextProvider locale={locale} messages={m} zone={zone}>
          <Providers>
            <a
              href="#main-content"
              className="sr-only z-50 rounded-md bg-primary p-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:start-4"
            >
              {m.site.skip}
            </a>
            <SiteHeader />
            <main id="main-content">{children}</main>
            <SiteFooter />
            <Toaster />
          </Providers>
        </TextProvider>
      </body>
    </html>
  );
}
