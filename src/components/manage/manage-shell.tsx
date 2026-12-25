"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useText } from "@/i18n/client";

const TABS = [
  { href: "/kelola/materi", name: "lessons" },
  { href: "/kelola/pola", name: "patterns" },
] as const;

export function ManageShell({
  title,
  path,
  action,
  children,
}: {
  title: string;
  path: string;
  action: ReactNode;
  children: ReactNode;
}) {
  const text = useText().m.manage;
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>{title}</h1>
        </div>
        <div className="line">
          <nav className="segmented" aria-label={text.sections}>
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
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}
