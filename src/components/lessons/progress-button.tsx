"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendJson } from "@/lib/send";
import type { ProgressStatus } from "@/lib/types";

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

  async function toggle() {
    const next: ProgressStatus = done ? "sedang" : "selesai";
    setPending(true);
    const result = await sendJson(`/api/lessons/${slug}/progress`, "PUT", {
      status: next,
    });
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
