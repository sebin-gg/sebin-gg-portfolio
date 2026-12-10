import { expect, test, type Page } from "@playwright/test";
import { links, navItems, profile, projects, resumeUrl } from "../src/lib/site";

const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
};

const clickVisibleButtons = async (page: Page) => {
  for (let round = 0; round < 2; round++) {
    const buttons = page.locator("button:not([aria-label^='Run command:'])");
    const total = await buttons.count();
    for (let i = 0; i < total; i++) {
      const button = buttons.nth(i);
      if (await button.isVisible()) await button.click({ force: true });
    }
  }
};

const clickHashAnchors = async (page: Page) => {
  const linksOnPage = page.locator("a:not(.sr-only)");
  const linkCount = await linksOnPage.count();
  for (let i = 0; i < linkCount; i++) {
    const link = linksOnPage.nth(i);
    if (!(await link.isVisible())) continue;
    const href = await link.getAttribute("href");
    if (!href?.startsWith("#")) continue;
    const before = page.url();
    await link.click({ force: true });
    await page
      .waitForURL((url) => url.href !== before, { timeout: 2000 })
      .catch(() => {
        // Hash/same-document clicks may settle without a URL change; continue tour.
      });
  }
};

test.describe("home page", () => {
  test("shows the name, tagline and profile highlights", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(profile.name);
    await expect(page.getByText(profile.tagline.slice(0, 32))).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Profile highlights" })).toBeVisible();
  });

  test("keeps the hero email on one line at narrow and laptop widths", async ({ page }) => {
    // The mobile project is iPhone 12 (390px), so 320px needs its own viewport.
    // 1024px is where the hero turns two-column and the card gets narrow; both
    // widths wrapped before the fix. /ml labels are Indic script and make the
    // row tighter than English, hence both routes.
    for (const width of [320, 1024]) {
      for (const path of ["/", "/ml"]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        // display: swap can change metrics mid-check; wait for the faces.
        await page.evaluate(() => document.fonts.ready);
        const email = page.locator('aside a[href^="mailto:"]').first();
        await expect(email).toBeVisible();
        const lines = await email.evaluate(
          (el) => new Set(Array.from(el.getClientRects()).map((rect) => Math.round(rect.top))).size,
        );
        expect(lines, `${path} hero email line count at ${width}px`).toBe(1);
        // One unwrapped rect is not enough: a line wider than the card is
        // clipped by its overflow-hidden box and the page-level overflow check
        // cannot see it. Pin the link inside its cell, the card and the
        // viewport, and prove the card itself has nothing to scroll.
        const box = await email.evaluate((el) => {
          const link = el.getBoundingClientRect();
          const cell = el.closest("dd")?.getBoundingClientRect();
          const card = el.closest("aside") as HTMLElement | null;
          return {
            link: { left: link.left, right: link.right, width: link.width },
            cell: cell && { left: cell.left, right: cell.right },
            card: card && {
              left: card.getBoundingClientRect().left,
              right: card.getBoundingClientRect().right,
              scrollWidth: card.scrollWidth,
              clientWidth: card.clientWidth,
            },
            viewport: document.documentElement.clientWidth,
          };
        });
        const cell = box.cell;
        const card = box.card;
        const label = `${path} hero email at ${width}px`;
        expect(box.link.width, `${label} has no width`).toBeGreaterThan(0);
        expect(cell, `${label} is not inside a fact cell`).not.toBeNull();
        expect(card, `${label} is not inside the highlights card`).not.toBeNull();
        if (!cell || !card) throw new Error(`${label} missing cell or card`);
        expect(box.link.left, `${label} starts left of its cell`).toBeGreaterThanOrEqual(
          cell.left - 0.5,
        );
        expect(box.link.right, `${label} overruns its cell`).toBeLessThanOrEqual(cell.right + 0.5);
        expect(box.link.right, `${label} is clipped by the card`).toBeLessThanOrEqual(
          card.right + 0.5,
        );
        expect(box.link.right, `${label} leaves the viewport`).toBeLessThanOrEqual(
          box.viewport + 0.5,
        );
        expect(
          card.scrollWidth,
          `${label} card scrolls horizontally (content clipped)`,
        ).toBeLessThanOrEqual(card.clientWidth + 1);
        // clientWidth excludes the vertical scrollbar, so a sub-scrollbar
        // overflow cannot hide inside the innerWidth difference.
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
          `${path} horizontal overflow at ${width}px`,
        ).toBe(true);
      }
    }
  });

  test("all section anchors point at elements that exist", async ({ page }) => {
    await page.goto("/");
    const hashLinks = page.locator('a[href^="#"]');
    const count = await hashLinks.count();
    expect(count).toBeGreaterThan(0);

    const ids: string[] = await page.evaluate(() =>
      Array.from(document.querySelectorAll("section[id], main[id]")).map((el) => el.id),
    );
    for (let i = 0; i < count; i++) {
      const href = await hashLinks.nth(i).getAttribute("href");
      expect(ids, `missing section target for ${href}`).toContain(href!.slice(1));
    }
  });

  test("every external link is absolute and opens safely", async ({ page }) => {
    await page.goto("/");
    const external = page.locator('a[href^="http"]');
    const count = await external.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const link = external.nth(i);
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^https:\/\//);
      expect(await link.getAttribute("target")).toBe("_blank");
      expect(await link.getAttribute("rel")).toContain("noopener");
      // Every project card links back to the real GitHub account.
      if (projects.some((p) => p.href === href)) {
        expect(href).toContain("github.com/sebin-gg");
      }
    }
  });

  test("resume and blog routes respond 200", async ({ request }) => {
    const resume = await request.get(resumeUrl);
    expect(resume.status()).toBe(200);
    expect(resume.headers()["content-type"]).toContain("application/pdf");
    const blog = await request.get("/blog");
    expect(blog.status()).toBe(200);
  });

  test("click tour of every button and link leaves no console or page errors", async ({ page }) => {
    const errors = collectErrors(page);

    await page.goto("/");
    await page.addStyleTag({
      content: "*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}",
    });

    // Theme toggle (desktop header) — click it a few times.
    const toggle = page.getByRole("button", { name: /switch to/i }).first();
    await toggle.click({ force: true });
    await toggle.click({ force: true });
    await toggle.click({ force: true });

    // Click every visible button, including the mobile menu when open.
    // Terminal command chips are skipped (smooth-anchor scroll makes later
    // elements unstable on slower engines); chip clicks are covered in
    // terminal.spec.ts instead.
    await clickVisibleButtons(page);

    // Click every on-page hash anchor. Cross-document path links (e.g. /blog,
    // /accessibility) are exercised by route/response tests; following them
    // here triggers Next.js client navigations and RSC/prefetch fetches that
    // produce non-deterministic console errors on WebKit, so the tour stays on
    // the home page to keep the "no console or page errors" assertion
    // meaningful for on-page interactions.
    await clickHashAnchors(page);

    await expect(page.getByText(profile.name).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("exposes social sharing meta tags for LinkedIn and X", async ({ page }) => {
    await page.goto("/");
    const meta = (selector: string, attr = "content") =>
      page.locator(selector).first().getAttribute(attr);

    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:description"]')).toHaveCount(1);
    // `og:image` comes from the `opengraph-image.tsx` file convention, which
    // overrides any configured `openGraph.images`. Assert exactly one, and that
    // it is that route, so the dead-config regression cannot come back.
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    expect(await meta('meta[property="og:image"]')).toMatch(/opengraph-image/);
    expect(await meta('meta[property="og:image:width"]')).toBe("1200");
    expect(await meta('meta[property="og:image:height"]')).toBe("630");
    expect(await meta('meta[property="og:image:alt"]')).toMatch(/Sebin Mathew/);
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    // Twitter cards are configured, not file-convention, so they use /og-image.
    expect(await meta('meta[name="twitter:image"]')).toMatch(/og-image/);
  });

  test("social profile links point at the real profiles", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "GitHub profile" }).first()).toHaveAttribute(
      "href",
      links.github.href,
    );
    await expect(page.getByRole("link", { name: "LinkedIn profile" }).first()).toHaveAttribute(
      "href",
      links.linkedin.href,
    );
    await expect(page.getByRole("link", { name: "X profile" }).first()).toHaveAttribute(
      "href",
      links.x.href,
    );
  });

  test("navigation covers the expected destinations", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) {
      // On small screens the links live inside the closed hamburger menu;
      // open it first, then assert from within.
      await page.getByRole("button", { name: "Open menu" }).click();
    }
    for (const item of navItems) {
      const link = page.getByRole("link", { name: item.label }).first();
      await expect(link).toHaveAttribute("href", item.href);
    }
  });
});
