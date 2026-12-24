import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <strong>{siteConfig.name}</strong>
        <Link href="/isi-warna">Isi warna</Link>
        <Link href="/scan">Scan kamera</Link>
        <Link href="/belajar">Belajar</Link>
        <Link href="/pola">Pola</Link>
        <Link href="/timer">Timer</Link>
      </div>
    </footer>
  );
}
