"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Globe } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useText } from "@/i18n/client";
import {
  LOCALES,
  LOCALE_COOKIE,
  cookieText,
  type Locale,
} from "@/i18n/locales";

const choices = Object.entries(LOCALES) as [Locale, (typeof LOCALES)[Locale]][];

/** Changes the language of every page. The choice stays in this browser. */
export function LanguageMenu() {
  const { locale, m } = useText();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className="language"
        title={m.site.language}
        aria-label={`${m.site.language}, ${LOCALES[locale].name}`}
        aria-busy={pending || undefined}
      >
        <Globe className="icon" aria-hidden />
        <span aria-hidden>{locale.toUpperCase()}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="language-list"
          align="end"
          sideOffset={8}
          collisionPadding={12}
        >
          <DropdownMenu.RadioGroup
            value={locale}
            onValueChange={(next) => {
              document.cookie = cookieText(LOCALE_COOKIE, next);
              startTransition(() => router.refresh());
            }}
          >
            {choices.map(([code, { name, tag }]) => (
              <DropdownMenu.RadioItem key={code} value={code} lang={tag}>
                {name}
                <DropdownMenu.ItemIndicator>
                  <Check className="icon" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
