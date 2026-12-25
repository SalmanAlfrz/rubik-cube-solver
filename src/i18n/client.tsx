"use client";

import { createContext, use, useEffect, useMemo, type ReactNode } from "react";
import { Direction } from "radix-ui";
import { ZONE_COOKIE, cookieText, directionOf, type Locale } from "./locales";
import { createText, type Messages, type Text } from "./text";

const TextContext = createContext<Text | null>(null);

export function TextProvider({
  locale,
  messages,
  zone,
  children,
}: {
  locale: Locale;
  messages: Messages;
  /** The reader's time zone, once their browser has told us. */
  zone?: string;
  children: ReactNode;
}) {
  const text = useMemo(
    () => createText(locale, messages, zone),
    [locale, messages, zone],
  );
  // Dates are written on the server, which cannot know where the reader is.
  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (here && here !== zone) document.cookie = cookieText(ZONE_COOKIE, here);
  }, [zone]);
  return (
    <TextContext value={text}>
      <Direction.Provider dir={directionOf(locale)}>
        {children}
      </Direction.Provider>
    </TextContext>
  );
}

export function useText() {
  const text = use(TextContext);
  if (!text) throw new Error("useText needs a TextProvider above it.");
  return text;
}
