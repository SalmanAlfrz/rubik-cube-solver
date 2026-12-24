import type { ReactNode } from "react";
import Link from "next/link";

const TABS = [
  { href: "/kelola/materi", label: "Materi" },
  { href: "/kelola/pola", label: "Pola" },
];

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
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>{title}</h1>
        </div>
        <div className="line">
          <nav className="segmented" aria-label="Bagian kelola">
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
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}
