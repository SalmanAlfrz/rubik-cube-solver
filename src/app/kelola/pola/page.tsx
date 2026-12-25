import { PatternManager } from "@/components/manage/pattern-manager";
import { pageTitle } from "@/i18n/server";
import { requirePermission } from "@/lib/session";
import { listAllPatterns } from "@/services/patterns.service";

export const generateMetadata = pageTitle((m) => m.manage.patternsTitle);

export default async function ManagePatternsPage() {
  await requirePermission({ patterns: ["manage"] }, "/kelola/pola");
  return <PatternManager patterns={await listAllPatterns()} />;
}
