import type { Metadata } from "next";
import { PatternManager } from "@/components/manage/pattern-manager";
import { listAllPatterns } from "@/lib/placeholder";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Kelola pola" };

export default async function ManagePatternsPage() {
  await requirePermission({ patterns: ["manage"] }, "/kelola/pola");
  return <PatternManager patterns={await listAllPatterns()} />;
}
