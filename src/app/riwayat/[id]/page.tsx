import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SolutionView } from "@/components/solver/solution-view";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/lib/session";
import { getSolve } from "@/services/solves.service";
import { idSchema } from "@/validators/common";

export const metadata: Metadata = { title: "Solusi tersimpan" };

export default async function SavedSolvePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const session = await requireSession(`/riwayat/${id}`);
  const solve = await getSolve(session.user.id, id);
  if (!solve) notFound();
  return (
    <SolutionView
      key={id}
      size={solve.cubeSize}
      cubeState={solve.cubeState}
      moves={solve.moves}
      action={
        <Button asChild variant="outline">
          <Link href="/riwayat">Kembali ke riwayat</Link>
        </Button>
      }
    />
  );
}
