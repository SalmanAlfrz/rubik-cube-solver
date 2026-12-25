import "server-only";
import { cache } from "react";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, ZONE_COOKIE, pickLocale } from "./locales";
import { loadMessages } from "./messages";
import { createText, isZone, type Messages } from "./text";

/** What the text of this request depends on: the reader's language and clock. */
export const getReader = cache(async () => {
  const [jar, sent] = await Promise.all([cookies(), headers()]);
  const zone = jar.get(ZONE_COOKIE)?.value;
  return {
    locale: pickLocale(
      jar.get(LOCALE_COOKIE)?.value,
      sent.get("accept-language"),
    ),
    zone: isZone(zone) ? zone : undefined,
  };
});

/** Text for pages and API routes. Client components call `useText()`. */
export const getText = cache(async () => {
  const { locale, zone } = await getReader();
  return createText(locale, await loadMessages[locale](), zone);
});

/** `export const generateMetadata = pageTitle((m) => m.timer.title);` */
export const pageTitle =
  (pick: (m: Messages) => string) => async (): Promise<Metadata> => ({
    title: pick((await getText()).m),
  });
