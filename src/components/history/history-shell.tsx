import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const TABS = [
  { href: "/riwayat", label: "Solusi" },
  { href: "/riwayat/waktu", label: "Waktu" },
];

export function HistoryShell({
  path,
  children,
}: {
  path: (typeof TABS)[number]["href"];
  children: ReactNode;
}) {
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>Riwayat</h1>
        </div>
        <nav className="segmented" aria-label="Jenis riwayat">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.href === path ? "page" : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}

export function GuestHistory({ path, what }: { path: string; what: string }) {
  return (
    <div className="empty">
      <h2>Riwayat tersimpan di akunmu</h2>
      <p>
        Masuk untuk menyimpan {what} dan membukanya lagi kapan saja. Tanpa akun
        pun semua fitur lain tetap bisa dipakai.
      </p>
      <div className="line">
        <Button asChild>
          <Link href={`/masuk?kembali=${path}`}>Masuk</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/daftar?kembali=${path}`}>Buat akun</Link>
        </Button>
      </div>
    </div>
  );
}
