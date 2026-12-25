"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useText } from "@/i18n/client";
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
  const { common } = useText().m;
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" aria-label={label}>
          <Trash2 className="icon" aria-hidden />
        </Button>
      }
      title={title}
      description={description}
      confirmLabel={common.remove}
      onConfirm={async () => {
        const sent = await sendJson(url, "DELETE");
        toast(sent.ok ? done : (sent.message ?? common.offline));
        if (sent.ok) router.refresh();
      }}
    />
  );
}
