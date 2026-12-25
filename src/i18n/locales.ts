// Every language the app speaks, in the order of the language menu.
// `tag` is what the browser and Intl get to see.
export const LOCALES = {
  id: { name: "Bahasa Indonesia", tag: "id-ID" },
  en: { name: "English", tag: "en-US" },
  de: { name: "Deutsch", tag: "de-DE" },
  fr: { name: "Français", tag: "fr-FR" },
  hu: { name: "Magyar", tag: "hu-HU" },
  ja: { name: "日本語", tag: "ja-JP" },
  nl: { name: "Nederlands", tag: "nl-NL" },
  pt: { name: "Português", tag: "pt-BR" },
  ru: { name: "Русский", tag: "ru-RU" },
  fil: { name: "Filipino", tag: "fil-PH" },
  vi: { name: "Tiếng Việt", tag: "vi-VN" },
  ar: { name: "العربية", tag: "ar" },
  es: { name: "Español", tag: "es-ES" },
  hi: { name: "हिन्दी", tag: "hi-IN" },
  it: { name: "Italiano", tag: "it-IT" },
  ko: { name: "한국어", tag: "ko-KR" },
  pl: { name: "Polski", tag: "pl-PL" },
  ro: { name: "Română", tag: "ro-RO" },
  sv: { name: "Svenska", tag: "sv-SE" },
  uk: { name: "Українська", tag: "uk-UA" },
  zh: { name: "中文", tag: "zh-CN" },
} as const;
export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "bahasa";
export const ZONE_COOKIE = "zona";
const YEAR = 60 * 60 * 24 * 365;
export const cookieText = (name: string, value: string) =>
  `${name}=${encodeURIComponent(value)}; path=/; max-age=${YEAR}; samesite=lax`;

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && Object.hasOwn(LOCALES, value);

export const directionOf = (locale: Locale) =>
  locale === "ar" ? "rtl" : "ltr";

/** Older or closely related codes that browsers may still send. */
const ALSO: Record<string, Locale> = { in: "id", ms: "id", tl: "fil" };

/**
 * The language someone picked in the menu, or else the best match for their
 * browser. Indonesian wins as soon as the browser lists it: the app is made
 * for Indonesian readers, and many of them use an English browser.
 */
export function pickLocale(
  chosen: string | undefined,
  acceptLanguage: string | null,
): Locale {
  if (isLocale(chosen)) return chosen;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...rest] = part.trim().toLowerCase().split(";");
      const q = rest.find((item) => item.trim().startsWith("q="));
      const base = tag.split("-")[0];
      return {
        locale: ALSO[base] ?? base,
        q: q ? Number(q.split("=")[1]) || 0 : 1,
      };
    })
    .filter(({ locale, q }) => q > 0 && isLocale(locale))
    .sort((a, b) => b.q - a.q)
    .map(({ locale }) => locale as Locale);
  if (wanted.includes(DEFAULT_LOCALE)) return DEFAULT_LOCALE;
  return wanted[0] ?? DEFAULT_LOCALE;
}
