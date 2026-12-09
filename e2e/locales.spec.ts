import { expect, test } from "@playwright/test";
import { getDictionary } from "../src/lib/i18n/dictionaries";
import { profile } from "../src/lib/site";
import type { Locale } from "../src/lib/locale";
import manifest from "../src/lib/i18n/manifest.json";

/**
 * Localized routes: one prerendered static page per manifest locale under
 * /[locale]/..., English canonical at the root. No client-side translation
 * code — content must already be in the served HTML.
 *
 * Expected strings come from the dictionaries, never as literals: specs stay
 * cspell-clean and track dictionary changes automatically.
 */

const LOCALES = (manifest as { code: Locale; native: string }[])
  .filter((entry) => entry.code !== "en")
  .map((entry) => ({ ...entry, dict: getDictionary(entry.code) }));

test.describe("localized routes", () => {
  test("English home stays canonical at / with no locale prefix", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Sebin Mathew/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sebin Mathew");
    expect(new URL(page.url()).pathname).toBe("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("shared Open Graph image URL returns a PNG", async ({ request }) => {
    const response = await request.get("/og-image");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });

  for (const locale of LOCALES) {
    test(`${locale.code} home prerenders translated content`, async ({ page }) => {
      await page.goto(`/${locale.code}`);
      // Translated section heading proves the dictionary rendered server-side.
      await expect(page.getByRole("heading", { name: locale.dict.projects.title })).toBeVisible();
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      // Localized content region: the single root layout keeps html lang=en
      // (no multi-root layouts, so 404 handling stays native), while the
      // main/header/footer regions carry the locale lang per WCAG H58.
      await expect(page.getByRole("main")).toHaveAttribute("lang", locale.code);
      await expect(
        page.getByRole("navigation", { name: locale.dict.common.language }),
      ).toBeAttached();
      // No locale JSON, no translation runtime fetched at runtime.
      const clientFetches = page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((entry) => entry.name.includes("i18n"))
          .map((entry) => entry.name),
      );
      expect(await clientFetches).toEqual([]);
    });

    test(`${locale.code} blog page renders localized chrome`, async ({ page }) => {
      await page.goto(`/${locale.code}/blog`);
      await expect(page.getByRole("main")).toHaveAttribute("lang", locale.code);
      await expect(page.getByRole("contentinfo")).toBeVisible();
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      // The [locale] layout template appends the site name to child titles.
      await expect(page).toHaveTitle(`${locale.dict.blog.title} · ${profile.name}`);
    });

    test(`${locale.code} accessibility page has localized metadata image`, async ({ page }) => {
      await page.goto(`/${locale.code}/accessibility`);
      await expect(page.getByRole("main")).toHaveAttribute("lang", locale.code);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      await expect(page).toHaveTitle(`${locale.dict.a11y.title} · ${profile.name}`);
    });
  }

  test("locale routes apply a distinct font variable each; English applies none", async ({
    page,
  }) => {
    const classListOf = async () =>
      ((await page.locator("html").getAttribute("class")) ?? "").split(" ").filter(Boolean);

    await page.goto("/");
    const englishClasses = await classListOf();
    const fontPreloads = await page.locator('link[rel="preload"][as="font"]').count();

    const extras = new Set<string>();
    for (const locale of LOCALES) {
      await page.goto(`/${locale.code}`);
      const classes = await classListOf();
      // Every English font variable survives, plus exactly one locale face.
      expect(classes).toEqual(expect.arrayContaining(englishClasses));
      expect(classes).toHaveLength(englishClasses.length + 1);
      const extra = classes.find((name) => !englishClasses.includes(name));
      expect(extra).toBeTruthy();
      extras.add(extra as string);
      // Both Indic faces are declared in the shared layout, so every route
      // preloads the same three files (Geist plus both Noto faces). Preload is
      // required: swap without it shifts layout on /hi (CLS 0.23, over the
      // Lighthouse budget) because the font then lands after first paint.
      await expect(page.locator('link[rel="preload"][as="font"]')).toHaveCount(fontPreloads);
    }
    // hi and ml must not share a face.
    expect(extras.size).toBe(LOCALES.length);
  });

  test("language switcher walks every locale and back", async ({ page }) => {
    const [first, second] = LOCALES;
    await page.goto("/");
    await page.addStyleTag({
      content: "*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}",
    });
    await page
      .getByRole("navigation", { name: getDictionary("en").common.language })
      .getByRole("link", { name: first.native })
      .click();
    // waitForURL (not toHaveURL): under heavy CI load Firefox can resolve the
    // URL assertion against the pre-navigation page; this pins the wait to
    // the navigation itself.
    await page.waitForURL((url) => url.pathname === `/${first.code}`, { waitUntil: "commit" });
    await expect(page.getByRole("main")).toHaveAttribute("lang", first.code);

    // Same page, second locale — proves cross-locale (not just en-out) switching.
    await page
      .getByRole("navigation", { name: first.dict.common.language })
      .getByRole("link", { name: second.native })
      .click();
    await page.waitForURL((url) => url.pathname === `/${second.code}`, { waitUntil: "commit" });
    await expect(page.getByRole("main")).toHaveAttribute("lang", second.code);

    // The switcher label is localized too — re-locate it in the last locale.
    await page
      .getByRole("navigation", { name: second.dict.common.language })
      .getByRole("link", { name: "English" })
      .click();
    await page.waitForURL(/\/$/, { waitUntil: "commit" });
    await expect(page.getByRole("main")).not.toHaveAttribute("lang");
  });

  test("switcher preserves the blog route across locales", async ({ page }) => {
    const target = LOCALES[LOCALES.length - 1];
    await page.goto("/blog");
    const switcher = page.getByRole("navigation", { name: getDictionary("en").common.language });
    await switcher.getByRole("link", { name: target.native }).click();
    await page.waitForURL((url) => url.pathname === `/${target.code}/blog`);
    await expect(page.getByRole("main")).toHaveAttribute("lang", target.code);
  });

  test("unknown locale returns 404, not an English page", async ({ page }) => {
    const response = await page.goto("/xx");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: getDictionary("en").notFound.heading }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: getDictionary("en").notFound.backHome }),
    ).toHaveAttribute("href", "/");
  });

  test("hreflang alternates cover every locale on the home page", async ({ page }) => {
    await page.goto("/");
    for (const locale of LOCALES) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${locale.code}"]`)).toHaveCount(1);
    }
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  });
});
