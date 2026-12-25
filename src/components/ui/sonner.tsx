"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      containerAriaLabel="Pemberitahuan"
      // Above the tab bar, which exists only on phones.
      offset={{ bottom: "calc(var(--tab-bar) + 24px)" }}
      mobileOffset={{ bottom: "calc(var(--tab-bar) + 16px)" }}
      toastOptions={{ unstyled: true, className: "toast" }}
    />
  );
}
