import { ColorEntry } from "@/components/solver/color-entry";
import { pageTitle } from "@/i18n/server";
import { isCubeSize } from "@/lib/cube";

export const generateMetadata = pageTitle((m) => m.home.fill);

export default async function ColorEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ ukuran?: string; baru?: string }>;
}) {
  const { ukuran, baru } = await searchParams;
  const size = Number(ukuran);
  return (
    <ColorEntry size={isCubeSize(size) ? size : null} fresh={baru === "1"} />
  );
}
