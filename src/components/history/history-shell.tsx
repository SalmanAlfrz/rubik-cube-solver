import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getText } from "@/i18n/server";

const TABS = [
  { href: "/riwayat", name: "solves" },
  { href: "/riwayat/waktu", name: "times" },
] as const;

export async function HistoryShell({
  path,
  children,
}: {
  path: (typeof TABS)[number]["href"];
  children: ReactNode;
}) {
  const text = (await getText()).m.history;
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>{text.title}</h1>
        </div>
        <nav className="segmented" aria-label={text.kinds}>
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.href === path ? "page" : undefined}
            >
              {text[tab.name]}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}

export async function GuestHistory({
  path,
  text,
}: {
  path: string;
  text: string;
}) {
  const { m } = await getText();
  return (
    <div className="empty">
      <h2>{m.history.guest}</h2>
      <p>{text}</p>
      <div className="line">
        <Button asChild>
          <Link href={`/masuk?kembali=${path}`}>{m.account.signIn}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/daftar?kembali=${path}`}>{m.account.signUp}</Link>
        </Button>
      </div>
    </div>
  );
}
