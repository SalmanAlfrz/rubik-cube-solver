"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Box, Grid3x3, History, Timer } from "lucide-react";

const links = [
  {
    href: "/isi-warna",
    also: ["/scan", "/solusi"],
    label: "Isi warna",
    icon: Grid3x3,
  },
  { href: "/belajar", label: "Belajar", icon: BookOpen },
  { href: "/pola", label: "Pola", icon: Box },
  { href: "/timer", label: "Timer", icon: Timer },
  { href: "/riwayat", label: "Riwayat", icon: History },
];

export function SiteNav() {
  const path = usePathname();
  return (
    <nav className="site-nav" aria-label="Utama">
      {links.map(({ href, also = [], label, icon: Icon }) => {
        const here = [href, ...also].some(
          (p) => path === p || path.startsWith(`${p}/`),
        );
        return (
          <Link key={href} href={href} aria-current={here ? "page" : undefined}>
            <Icon className="icon" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
