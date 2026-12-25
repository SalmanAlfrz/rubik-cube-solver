"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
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
  const { m } = useText();
  const done = now === "selesai";

  // Opening a lesson counts as starting it. A failure here is not worth a
  // message: the reader did not ask for anything yet.
  const starting = useRef<Promise<unknown>>(null);
  useEffect(() => {
    if (status !== "belum") return;
    starting.current ??= save(slug, "sedang").then((result) => {
      // Someone may already be back at the list, which still shows the old status.
      if (result.ok) router.refresh();
    });
  }, [slug, status, router]);

  async function toggle() {
    const next: ProgressStatus = done ? "sedang" : "selesai";
    setPending(true);
    await starting.current;
    const result = await save(slug, next);
    setPending(false);
    if (!result.ok) return void toast(result.message ?? m.common.offline);
    setNow(next);
    toast(done ? m.lessons.unmarked : m.lessons.markedNow);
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
      {done ? m.lessons.marked : m.lessons.mark}
    </Button>
  );
}
