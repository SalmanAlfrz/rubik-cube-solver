"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useText } from "@/i18n/client";
import { sendJson } from "@/lib/send";

/** A dialog with one form that saves through the API. */
export function FormDialog({
  trigger,
  title,
  submitLabel,
  saved,
  url,
  method,
  values,
  canSave = true,
  onOpen,
  children,
}: {
  trigger: ReactNode;
  title: string;
  submitLabel: string;
  saved: string;
  url: string;
  method: "POST" | "PATCH";
  /** Turns the submitted form into the JSON body. */
  values: (data: FormData) => unknown;
  canSave?: boolean;
  onOpen?: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState("");
  const router = useRouter();
  const { m } = useText();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setProblem("");
          onOpen?.();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <form
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            const body = values(new FormData(e.currentTarget));
            setPending(true);
            const sent = await sendJson(url, method, body);
            setPending(false);
            if (!sent.ok) return setProblem(sent.message ?? m.common.offline);
            setOpen(false);
            toast(saved);
            router.refresh();
          }}
        >
          <div className="line apart">
            <DialogTitle asChild>
              <h2>{title}</h2>
            </DialogTitle>
            <DialogClose className="stage-tool" aria-label={m.common.close}>
              <X className="icon" aria-hidden />
            </DialogClose>
          </div>
          {children}
          {problem && (
            <div className="warning" role="alert">
              <div>
                <strong>{problem}</strong>
              </div>
            </div>
          )}
          <div className="line">
            <Button type="submit" disabled={pending || !canSave}>
              {pending ? m.manage.saving : submitLabel}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {m.common.cancel}
              </Button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
