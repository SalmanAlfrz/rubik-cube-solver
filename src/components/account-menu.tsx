"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useText } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";

export function AccountMenu({ name }: { name: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const { m } = useText();

  async function signOut() {
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw new Error("sign-out failed");
      router.replace("/");
      router.refresh();
    } catch {
      toast(m.account.signOutFailed);
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <span className="who">{name}</span>
      <button type="button" onClick={signOut} disabled={pending}>
        {m.account.signOut}
      </button>
    </>
  );
}
