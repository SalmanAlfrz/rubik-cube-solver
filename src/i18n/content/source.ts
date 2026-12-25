import { lessonSeed } from "../../db/seed/lessons.ts";
import { patternSeed } from "../../db/seed/patterns.ts";
import { parseLesson, type LessonBlock } from "../../lib/lesson-content.ts";

/** Changes every text of a lesson, in reading order. Formulas stay as they are. */
export function mapTexts(
  blocks: LessonBlock[],
  change: (text: string) => string,
): LessonBlock[] {
  return blocks.map((block) => {
    switch (block.type) {
      case "notation":
        return block;
      case "list":
        return { ...block, items: block.items.map(change) };
      case "demo": {
        const { title, body, button } = block.demo;
        return {
          ...block,
          demo: {
            ...block.demo,
            title: title && change(title),
            body: body.map(change),
            button: button && change(button),
          },
        };
      }
      default:
        return { ...block, text: change(block.text) };
    }
  });
}

/**
 * The Indonesian texts of the starting lessons and patterns, by slug. A
 * translation lists the same texts in the same order. A text that appeared
 * before, such as the name of a button, is not listed again.
 */
export function sourceTexts(): Record<string, string[]> {
  const seen = new Set<string>();
  const fresh = (texts: string[]) =>
    texts.filter((text) => !seen.has(text) && seen.add(text));
  return Object.fromEntries([
    ...lessonSeed.map(({ slug, title, summary, content }) => {
      const texts: string[] = [title, summary];
      mapTexts(parseLesson(content).blocks, (text) => {
        texts.push(text);
        return text;
      });
      return [slug, fresh(texts)];
    }),
    ...patternSeed.map(({ slug, name, description }) => [
      slug,
      fresh([name, description]),
    ]),
  ]);
}
