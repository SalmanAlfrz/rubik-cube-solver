"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { sendJson } from "@/lib/send";

/** Trash icon that confirms, deletes through the API, and refreshes the page. */
export function DeleteButton({
  url,
  label,
  title,
  description,
  done,
}: {
  url: string;
  label: string;
  title: string;
  description: string;
  done: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" aria-label={label}>
          <Trash2 className="icon" aria-hidden />
        </Button>
      }
      title={title}
      description={description}
      confirmLabel="Hapus"
      onConfirm={async () => {
        const sent = await sendJson(url, "DELETE");
        toast(sent.ok ? done : sent.message);
        if (sent.ok) router.refresh();
      }}
    />
  );
}
