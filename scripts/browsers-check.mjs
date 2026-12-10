#!/usr/bin/env node
/**
 * Chrome-family browser sweep via puppeteer-core (no Playwright browsers):
 * discovers every installed Chromium-based browser and runs the shared site
 * audit in each one. Covers Thorium, Chrome, Chromium, Brave, Edge, Vivaldi,
 * Opera, Chromium forks on the box.
 *
 * Usage: pnpm build && pnpm check:browsers
 * Env:   BROWSERS="chrome,edge" to restrict, CHECK_CONCURRENCY=2 (default).
 */
import { resolve } from "node:path";
import {
  checkSite,
  createLimiter,
  launch,
  report,
  requireBuild,
  root,
  serve,
  stopServer,
} from "./lib/browser-check.mjs";
import { resolveChromeFamily } from "./lib/browser-candidates.mjs";

const wanted = process.env.BROWSERS?.split(",").map((s) => s.trim().toLowerCase()) ?? null;
// Discovery (including Windows install paths) lives in browser-candidates.mjs
// so `check-all.sh` gates on exactly the browsers this sweep can launch.
const found = resolveChromeFamily().filter(({ id }) => !wanted || wanted.includes(id));

if (found.length === 0) {
  console.error(
    "✗ No Chrome-family browser found. Set BROWSERS or install one (thorium/chrome/brave/edge/vivaldi/opera).",
  );
  process.exit(1);
}

requireBuild();
const { server, base } = await serve(3300);
const limiter = createLimiter(Number(process.env.CHECK_CONCURRENCY ?? 2));

try {
  console.log(`Auditing ${found.length} browser(s) against ${base}`);
  const results = await Promise.all(
    found.map(({ id, name, path }) =>
      limiter(async () => {
        console.log(`▸ ${name}: ${path}`);
        const browser = await launch(path);
        if (!browser) return { id, ok: false, error: `could not launch ${path}` };
        const failures = await checkSite(browser, base, {
          screenshotsDir: resolve(root, "docs/screenshots", id),
        });
        await browser.close();
        return { id, ok: report(name, failures) };
      }),
    ),
  );

  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    console.error(`✗ ${failed.length} browser(s) failed checks:`);
    for (const f of failed) console.error(`  - ${f.id}${f.error ? `: ${f.error}` : ""}`);
    process.exit(1);
  }
  console.log(`✔ All ${results.length} browser(s) passed.`);
} finally {
  stopServer(server);
}
