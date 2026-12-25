import "server-only";
import { parseLesson } from "@/lib/lesson-content";
import type { Lesson, LessonSummary, Pattern } from "@/lib/types";
import type { Locale } from "../locales";
import { getReader } from "../server";
import { mapTexts, sourceTexts } from "./source";

type Content = Record<string, string[]>;

const load: Record<Exclude<Locale, "id">, () => Promise<Content>> = {
  en: async () => (await import("./en")).en,
  de: async () => (await import("./de")).de,
  fr: async () => (await import("./fr")).fr,
  hu: async () => (await import("./hu")).hu,
  ja: async () => (await import("./ja")).ja,
  nl: async () => (await import("./nl")).nl,
  pt: async () => (await import("./pt")).pt,
  ru: async () => (await import("./ru")).ru,
  fil: async () => (await import("./fil")).fil,
  vi: async () => (await import("./vi")).vi,
  ar: async () => (await import("./ar")).ar,
  es: async () => (await import("./es")).es,
  hi: async () => (await import("./hi")).hi,
  it: async () => (await import("./it")).it,
  ko: async () => (await import("./ko")).ko,
  pl: async () => (await import("./pl")).pl,
  ro: async () => (await import("./ro")).ro,
  sv: async () => (await import("./sv")).sv,
  uk: async () => (await import("./uk")).uk,
  zh: async () => (await import("./zh")).zh,
};

const dictionaries = new Map<Locale, Promise<Map<string, string>>>();

async function buildDictionary(locale: Exclude<Locale, "id">) {
  const translated = await load[locale]();
  return new Map(
    Object.entries(sourceTexts()).flatMap(([slug, texts]) =>
      texts.map((text, i): [string, string] => [text, translated[slug][i]]),
    ),
  );
}

/**
 * Translates texts the app came with. What an admin wrote or changed is not in
 * the dictionary, so it is shown the way they wrote it.
 */
async function getTranslator() {
  const { locale } = await getReader();
  if (locale === "id") return (text: string) => text;
  let pending = dictionaries.get(locale);
  if (!pending) {
    pending = buildDictionary(locale);
    dictionaries.set(locale, pending);
  }
  const dictionary = await pending;
  return (text: string) => dictionary.get(text) ?? text;
}

export async function localLessons<T extends LessonSummary>(lessons: T[]) {
  const translate = await getTranslator();
  return lessons.map((lesson) => ({
    ...lesson,
    title: translate(lesson.title),
    summary: translate(lesson.summary),
  }));
}

/** One lesson, with its text already split into blocks. */
export async function localLesson(lesson: Lesson) {
  const [translate, [{ content, ...rest }]] = await Promise.all([
    getTranslator(),
    localLessons([lesson]),
  ]);
  return { ...rest, blocks: mapTexts(parseLesson(content).blocks, translate) };
}

export async function localPatterns<T extends Pattern>(patterns: T[]) {
  const translate = await getTranslator();
  return patterns.map((pattern) => ({
    ...pattern,
    name: translate(pattern.name),
    description: translate(pattern.description),
  }));
}
