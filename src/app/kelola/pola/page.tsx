import type { Metadata } from "next";
import { PatternManager } from "@/components/manage/pattern-manager";
import { requirePermission } from "@/lib/session";
import { listAllPatterns } from "@/services/patterns.service";

export const metadata: Metadata = { title: "Kelola pola" };

export default async function ManagePatternsPage() {
  await requirePermission({ patterns: ["manage"] }, "/kelola/pola");
  return <PatternManager patterns={await listAllPatterns()} />;
}
