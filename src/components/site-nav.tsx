"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useText } from "@/i18n/client";
import { BookOpen, Box, Grid3x3, History, Timer } from "lucide-react";

const links = [
  {
    href: "/isi-warna",
    also: ["/scan", "/solusi"],
    label: "fill",
    icon: Grid3x3,
  },
  { href: "/belajar", label: "learn", icon: BookOpen },
  { href: "/pola", label: "patterns", icon: Box },
  { href: "/timer", label: "timer", icon: Timer },
  { href: "/riwayat", label: "history", icon: History },
] as const;

export function SiteNav() {
  const path = usePathname();
  const { m } = useText();
  return (
    <nav className="site-nav" aria-label={m.site.mainNav}>
      {links.map(({ href, label, icon: Icon, ...link }) => {
        const here = [href, ...("also" in link ? link.also : [])].some(
          (p) => path === p || path.startsWith(`${p}/`),
        );
        return (
          <Link key={href} href={href} aria-current={here ? "page" : undefined}>
            <Icon className="icon" aria-hidden />
            {m.nav[label]}
          </Link>
        );
      })}
    </nav>
  );
}
