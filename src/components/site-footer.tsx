import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getText } from "@/i18n/server";

export async function SiteFooter() {
  const { m } = await getText();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <strong>{siteConfig.name}</strong>
        <Link href="/isi-warna">{m.nav.fill}</Link>
        <Link href="/scan">{m.nav.scan}</Link>
        <Link href="/belajar">{m.nav.learn}</Link>
        <Link href="/pola">{m.nav.patterns}</Link>
        <Link href="/timer">{m.nav.timer}</Link>
      </div>
    </footer>
  );
}
