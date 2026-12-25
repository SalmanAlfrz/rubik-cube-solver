"use client";

import { Toaster as Sonner } from "sonner";
import { useText } from "@/i18n/client";

export function Toaster() {
  const { m } = useText();
  return (
    <Sonner
      position="bottom-center"
      containerAriaLabel={m.site.notices}
      // Above the tab bar, which exists only on phones.
      offset={{ bottom: "calc(var(--tab-bar) + 24px)" }}
      mobileOffset={{ bottom: "calc(var(--tab-bar) + 16px)" }}
      toastOptions={{ unstyled: true, className: "toast" }}
    />
  );
}
