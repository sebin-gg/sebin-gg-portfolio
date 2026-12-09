#!/usr/bin/env node
/**
 * Gate helper for `scripts/check-all.sh`: exit 0 when the requested browser
 * family is installed, 1 when it is not, and print what was found.
 *
 * Usage: node scripts/browser-availability.mjs thorium|chrome-family
 *
 * check-all.sh used to gate on `command -v`, which never matches on Windows
 * (browsers live under Program Files / LOCALAPPDATA). This asks the same
 * discovery the checks themselves use, so the gate cannot disagree with them.
 */
import { resolveChromeFamily, resolveThorium } from "./lib/browser-candidates.mjs"; // skipcq: JS-0833

const family = process.argv[2];

if (family === "thorium") {
  const path = resolveThorium();
  if (!path) process.exit(1);
  console.log(path);
} else if (family === "chrome-family") {
  const found = resolveChromeFamily();
  if (found.length === 0) process.exit(1);
  for (const { id, path } of found) console.log(`${id} ${path}`);
} else {
  console.error("usage: browser-availability.mjs thorium|chrome-family");
  process.exit(2);
}
