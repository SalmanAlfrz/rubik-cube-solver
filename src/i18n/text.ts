import type { id } from "./messages/id.ts";
import { LOCALES, type Locale } from "./locales.ts";

/** One form per plural category; every language needs at least `other`. */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};
type Same<T> = T extends string
  ? string
  : T extends { other: string }
    ? Plural
    : { [K in keyof T]: Same<T[K]> };
export type Messages = Same<typeof id>;

type Values = Record<string, string | number>;

/** Puts values into the {places} of a message. */
export const fill = (message: string, values: Values) =>
  message.replace(/\{(\w+)\}/g, (place, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : place,
  );

const DEFAULT_ZONE = "Asia/Jakarta";
export const isZone = (zone: unknown): zone is string => {
  try {
    return (
      typeof zone === "string" &&
      Boolean(Intl.DateTimeFormat("en", { timeZone: zone }))
    );
  } catch {
    return false;
  }
};

export type Text = ReturnType<typeof createText>;

/** Everything a page needs to speak one language. */
export function createText(
  locale: Locale,
  m: Messages,
  timeZone: string = DEFAULT_ZONE,
) {
  const { tag } = LOCALES[locale];
  const plurals = new Intl.PluralRules(tag);
  const words = new Intl.ListFormat(tag, { type: "conjunction" });
  // Dates use the same digits as moves and times, also in Arabic.
  const date = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(`${tag}-u-nu-latn`, { ...options, timeZone });
  const full = date({ dateStyle: "medium", timeStyle: "short" });
  const short = date({ day: "numeric", month: "short" });
  // Chinese and Japanese put no space between sentences.
  const gap = locale === "zh" || locale === "ja" ? "" : " ";
  return {
    locale,
    m,
    /** The form that goes with `n`, filled in. */
    count: (forms: Plural, n: number, values: Values = {}) =>
      fill(forms[plurals.select(n)] ?? forms.other, { n, ...values }),
    /** "a, b, and c" */
    list: (items: string[]) => words.format(items),
    sentences: (...parts: string[]) => parts.join(gap),
    capitalize: (word: string) =>
      word.charAt(0).toLocaleUpperCase(tag) + word.slice(1),
    dateTime: (iso: string) => full.format(new Date(iso)),
    day: (iso: string) => short.format(new Date(iso)),
  };
}
