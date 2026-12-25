import type { Locale } from "../locales.ts";
import type { Messages } from "../text.ts";

/** Loads one language; the others stay out of memory until someone needs them. */
export const loadMessages: Record<Locale, () => Promise<Messages>> = {
  id: async () => (await import("./id.ts")).id,
  en: async () => (await import("./en.ts")).en,
  de: async () => (await import("./de.ts")).de,
  fr: async () => (await import("./fr.ts")).fr,
  hu: async () => (await import("./hu.ts")).hu,
  ja: async () => (await import("./ja.ts")).ja,
  nl: async () => (await import("./nl.ts")).nl,
  pt: async () => (await import("./pt.ts")).pt,
  ru: async () => (await import("./ru.ts")).ru,
  fil: async () => (await import("./fil.ts")).fil,
  vi: async () => (await import("./vi.ts")).vi,
  ar: async () => (await import("./ar.ts")).ar,
  es: async () => (await import("./es.ts")).es,
  hi: async () => (await import("./hi.ts")).hi,
  it: async () => (await import("./it.ts")).it,
  ko: async () => (await import("./ko.ts")).ko,
  pl: async () => (await import("./pl.ts")).pl,
  ro: async () => (await import("./ro.ts")).ro,
  sv: async () => (await import("./sv.ts")).sv,
  uk: async () => (await import("./uk.ts")).uk,
  zh: async () => (await import("./zh.ts")).zh,
};
