import type { Metadata } from "next";
import { ColorEntry } from "@/components/solver/color-entry";
import { isCubeSize } from "@/lib/cube";

export const metadata: Metadata = { title: "Isi warna kubus" };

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
