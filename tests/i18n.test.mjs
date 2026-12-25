import test from "node:test";
import assert from "node:assert/strict";
import { lessonSeed } from "../src/db/seed/lessons.ts";
import { patternSeed } from "../src/db/seed/patterns.ts";
import { issueText, moveText } from "../src/i18n/cube-text.ts";
import { sourceTexts } from "../src/i18n/content/source.ts";
import { DEFAULT_LOCALE, LOCALES, pickLocale } from "../src/i18n/locales.ts";
import { loadMessages } from "../src/i18n/messages/index.ts";
import { createText } from "../src/i18n/text.ts";
import { EMPTY, checkCube, solvedState } from "../src/lib/cube/index.ts";

const languages = Object.keys(LOCALES);
const translations = languages.filter((code) => code !== DEFAULT_LOCALE);
const source = await loadMessages[DEFAULT_LOCALE]();

const isPlural = (value) => typeof value === "object" && "other" in value;
/** Every message with its path: plain texts and plurals. */
const flatten = (messages, path = "") =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string" || isPlural(value)
      ? [[path + key, value]]
      : flatten(value, `${path}${key}.`),
  );
/** The parts a translation has to keep: {values}, <links> and **bold**. */
const marks = (key, text) => {
  const found = new Set(text.match(/\{\w+\}|<\/?\w+>|\*\*/g));
  // A move may name the side ("right") or the whole face ("the right side").
  if (key.startsWith("move.") && found.delete("{face}")) found.add("{side}");
  return [...found].sort().join(" ");
};

test("every language has every message, with the same values in it", async () => {
  const original = new Map(flatten(source));
  for (const code of translations) {
    const messages = new Map(flatten(await loadMessages[code]()));
    assert.deepEqual([...messages.keys()], [...original.keys()], code);
    for (const [key, value] of messages) {
      const from = original.get(key);
      const at = `${code} ${key}`;
      assert.equal(isPlural(value), isPlural(from), at);
      const text = isPlural(value) ? value.other : value;
      assert.ok(text.trim(), at);
      assert.equal(
        marks(key, text),
        marks(key, isPlural(from) ? from.other : from),
        at,
      );
    }
  }
});

test("numbers get the right form in every language", async () => {
  for (const code of languages) {
    const rules = new Intl.PluralRules(LOCALES[code].tag);
    const needed = new Set(
      Array.from({ length: 200 }, (_, n) => rules.select(n)),
    );
    for (const [key, value] of flatten(await loadMessages[code]())) {
      if (!isPlural(value)) continue;
      // In Hungarian a word stays the same after any number.
      for (const form of code === "hu" ? ["other"] : needed)
        assert.ok(value[form]?.trim(), `${code} ${key} ${form}`);
    }
  }
});

test("every color has its own letter on the keyboard", async () => {
  for (const code of languages) {
    const { color, letter } = await loadMessages[code]();
    const letters = Object.values(letter);
    assert.equal(new Set(letters).size, 6, code);
    assert.ok(
      letters.every((l) => /^[A-Z]$/.test(l)),
      code,
    );
    assert.equal(new Set(Object.values(color)).size, 6, code);
  }
});

test("lessons and patterns are translated in full", async () => {
  const original = sourceTexts();
  for (const code of translations) {
    const content = (await import(`../src/i18n/content/${code}.ts`))[code];
    assert.deepEqual(Object.keys(content), Object.keys(original), code);
    for (const [slug, texts] of Object.entries(original)) {
      assert.equal(content[slug].length, texts.length, `${code} ${slug}`);
      for (const [i, text] of content[slug].entries()) {
        assert.ok(text.trim(), `${code} ${slug} ${i}`);
        assert.equal(
          text.split("**").length % 2,
          1,
          `${code} ${slug} ${i}: open bold`,
        );
      }
    }
  }
});

test("the Indonesian texts say rubik", () => {
  const texts = JSON.stringify([source, lessonSeed, patternSeed]);
  assert.doesNotMatch(texts, /kubus/i);
});

test("what is wrong with a cube can be said in every language", async () => {
  const solved = solvedState(3);
  const [empty] = checkCube(EMPTY + solved.slice(1));
  const [count] = checkCube(`R${solved.slice(1)}`);
  for (const code of languages) {
    const text = createText(code, await loadMessages[code]());
    for (const issue of [empty, count]) {
      const { title, advice } = issueText(text, issue);
      assert.ok(title && advice, code);
      assert.doesNotMatch(title + advice, /[{}]|undefined/, code);
    }
    // Times and moves use these digits too, also in Arabic and Hindi.
    assert.match(text.dateTime("2026-08-17T03:00:00Z"), /2026/, code);
  }
});

test("every kind of move can be said in every language", async () => {
  for (const code of languages) {
    const m = await loadMessages[code]();
    for (const [move, size] of [
      ["R", 3],
      ["U'", 3],
      ["F2", 3],
      ["M", 3],
      ["x", 3],
      ["Rw", 4],
      ["2R", 4],
      ["3Rw2", 5],
    ])
      for (const color of ["R", null]) {
        const said = moveText(m, move, size, color);
        assert.ok(said, `${code} ${move}`);
        assert.doesNotMatch(said, /[{}]/, `${code} ${move}`);
      }
  }
});

test("the first visit follows the browser, but Indonesian goes first", () => {
  assert.equal(pickLocale("ja", "de"), "ja");
  assert.equal(pickLocale("xx", "de-AT,en;q=0.8"), "de");
  assert.equal(pickLocale(undefined, "en-US,en;q=0.9,id;q=0.8"), "id");
  assert.equal(pickLocale(undefined, "tl"), "fil");
  assert.equal(pickLocale(undefined, "xx,fr;q=0.5,sv;q=0.7"), "sv");
  assert.equal(pickLocale(undefined, "de;q=0,toString"), "id");
  assert.equal(pickLocale(undefined, null), "id");
});
