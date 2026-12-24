"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendJson } from "@/lib/send";
import type { ProgressStatus } from "@/lib/types";

const save = (slug: string, status: ProgressStatus) =>
  sendJson(`/api/lessons/${slug}/progress`, "PUT", { status });

export function ProgressButton({
  slug,
  status,
}: {
  slug: string;
  status: ProgressStatus;
}) {
  const [now, setNow] = useState(status);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const done = now === "selesai";

  // Opening a lesson counts as starting it. A failure here is not worth a
  // message: the reader did not ask for anything yet.
  const starting = useRef<Promise<unknown>>(null);
  useEffect(() => {
    if (status === "belum") starting.current ??= save(slug, "sedang");
  }, [slug, status]);

  async function toggle() {
    const next: ProgressStatus = done ? "sedang" : "selesai";
    setPending(true);
    await starting.current;
    const result = await save(slug, next);
    setPending(false);
    if (!result.ok) return void toast(result.message);
    setNow(next);
    toast(done ? "Tanda selesai dibatalkan" : "Materi ditandai selesai");
    router.refresh();
  }
  return (
    <Button
      size="lg"
      variant={done ? "outline" : "default"}
      aria-pressed={done}
      disabled={pending}
      onClick={toggle}
    >
      {done && <Check className="icon" aria-hidden />}
      {done ? "Sudah selesai" : "Tandai selesai"}
    </Button>
  );
}
