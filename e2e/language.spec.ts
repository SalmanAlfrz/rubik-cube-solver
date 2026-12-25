import { expect, test, type Page } from "@playwright/test";
import {
  LOCALES,
  LOCALE_COOKIE,
  directionOf,
  type Locale,
} from "../src/i18n/locales.ts";
import { ar } from "../src/i18n/messages/ar.ts";
import { de } from "../src/i18n/messages/de.ts";
import { id } from "../src/i18n/messages/id.ts";
import { headers, open, origin, reload } from "./helpers.ts";

const menu = (page: Page, now: Locale, label: string) =>
  page
    .getByRole("banner")
    .getByRole("button", { name: `${label}, ${LOCALES[now].name}` });
const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test("a visitor picks a language and keeps it", async ({ page }) => {
  await open(page, "/");
  await expect(heading(page)).toHaveText(id.home.title);

  await menu(page, "id", id.site.language).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(
    Object.keys(LOCALES).length,
  );
  await page.getByRole("menuitemradio", { name: "العربية" }).click();
  await expect(heading(page)).toHaveText(ar.home.title);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");

  // Other pages, a reload and the answers of the server follow.
  await open(page, "/isi-warna");
  await expect(heading(page)).toHaveText(ar.home.fill);
  await reload(page);
  await expect(heading(page)).toHaveText(ar.home.fill);
  const answer = await page.request.post("/api/solve", {
    headers,
    data: { cubeState: "UUU" },
  });
  expect(answer.status()).toBe(422);
  expect(JSON.stringify(await answer.json())).not.toContain("Ukuran");

  // By keyboard, typing the first letters.
  const button = menu(page, "ar", ar.site.language);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.type("bah");
  await expect(
    page.getByRole("menuitemradio", { name: LOCALES.id.name }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText(id.home.fill);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("the first visit follows the browser", async ({ browser }) => {
  for (const [locale, title] of [
    ["de-AT", de.home.title],
    ["tr-TR", id.home.title],
  ]) {
    const context = await browser.newContext({ locale, baseURL: origin });
    const page = await context.newPage();
    await open(page, "/");
    await expect(heading(page)).toHaveText(title);
    await context.close();
  }
});

test("lessons and patterns are translated too", async ({ page, context }) => {
  const see = async (locale: Locale, address: string) => {
    await context.addCookies([
      { name: LOCALE_COOKIE, value: locale, url: origin },
    ]);
    await open(page, address);
    return heading(page).innerText();
  };
  for (const address of ["/belajar/notasi", "/pola/papan-catur"]) {
    const titles = new Set<string>();
    for (const locale of ["id", "en", "ja", "ru"] as const)
      titles.add(await see(locale, address));
    expect(titles.size, address).toBe(4);
  }
});

// The words differ a lot in length, and the narrow widths leave little room.
const codes = Object.keys(LOCALES) as Locale[];
for (const [part, group] of [
  codes.slice(0, 7),
  codes.slice(7, 14),
  codes.slice(14),
].entries())
  test(`the pages have room for every language, part ${part + 1}`, async ({
    page,
    context,
  }) => {
    for (const locale of group) {
      await context.addCookies([
        { name: LOCALE_COOKIE, value: locale, url: origin },
      ]);
      for (const address of ["/isi-warna?ukuran=5&baru=1", "/belajar"]) {
        await open(page, address);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          directionOf(locale),
        );
        for (const width of [1201, 801, 330]) {
          await page.setViewportSize({ width, height: 800 });
          const found = await page.evaluate(() => {
            const box = (el: Element) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              return range.getBoundingClientRect();
            };
            const links = [...document.querySelectorAll(".site-nav a")]
              .map(box)
              .sort((a, b) => a.left - b.left);
            return {
              tooWide: document.documentElement.scrollWidth > innerWidth,
              overlap: links.some(
                (link, i) => i > 0 && link.left < links[i - 1].right,
              ),
              // The menu moves to a second row when it does not fit.
              header: document.querySelector("header")!.clientHeight > 70,
              clipped: [
                ...document.querySelectorAll(".around .sticker"),
              ].filter(
                (el) =>
                  el.scrollWidth > el.clientWidth ||
                  el.scrollHeight > el.clientHeight,
              ).length,
            };
          });
          expect(found, `${locale} ${address} ${width}px`).toEqual({
            tooWide: false,
            overlap: false,
            header: false,
            clipped: 0,
          });
        }
      }
    }
  });
