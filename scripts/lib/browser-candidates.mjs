/**
 * Installed-browser discovery shared by the Thorium check, the Chrome-family
 * sweep, and the `check-all.sh` gates.
 *
 * The gates used to test `command -v google-chrome` and friends, which is
 * Linux-only: on Windows the browsers live under Program Files / LOCALAPPDATA
 * and no launcher is on PATH, so `pnpm check:all` silently skipped both checks
 * on a machine that had Chrome and Thorium installed. Discovery belongs next
 * to the launch paths, not in shell name lookups.
 *
 * Env overrides stay first: THORIUM_PATH wins for Thorium, and the per-browser
 * `<ID>_PATH` (CHROME_PATH, EDGE_PATH, …) wins for the sweep.
 */
import { resolveBrowserBinary } from "./browser-binary.mjs"; // skipcq: JS-0833 — ESM parsed with sourceType: script

const { ProgramFiles, LOCALAPPDATA: LocalAppData } = process.env;
// Windows exposes this one with parentheses in the name.
const ProgramFilesX86 = process.env["ProgramFiles(x86)"];
const windows = [ProgramFiles, ProgramFilesX86, LocalAppData].filter(Boolean);

/** `<base>/<relative>` for every Windows install root that exists on the box. */
function windowsPaths(relatives) {
  return windows.flatMap((base) => relatives.map((relative) => `${base}\\${relative}`));
}

export const THORIUM_CANDIDATES = [
  process.env.THORIUM_PATH,
  ...windowsPaths(["Thorium\\Application\\thorium.exe"]),
  "/usr/bin/thorium-browser",
  "/usr/bin/thorium",
  `${process.env.HOME}/.local/bin/thorium`,
].filter(Boolean);

/**
 * One entry per audited Chrome-family browser: id, display name, the executable
 * names its env override may point at, and the install paths to try. Every
 * match is audited.
 *
 * Thorium and Edge are deliberately absent: the owner asked for them to stay out
 * of the sweeps (Thorium leaks processes on Windows and Edge is not a target).
 * `pnpm check:thorium` still exists as a manual one-off.
 *
 * The env override only counts when the file it names looks like that browser
 * (`exes`), because CHROME_PATH on this machine points at a Thorium wrapper: a
 * blind override made the sweep launch Thorium and report "Chrome".
 */
export const CHROME_FAMILY_CANDIDATES = [
  {
    id: "chrome",
    name: "Chrome",
    env: process.env.CHROME_PATH,
    exes: ["chrome.exe", "chrome"],
    paths: [
      ...windowsPaths([
        "Google\\Chrome\\Application\\chrome.exe",
        "Google\\Chrome Beta\\Application\\chrome.exe",
        "Google\\Chrome SxS\\Application\\chrome.exe",
      ]),
      "/usr/bin/google-chrome-stable",
      "/usr/bin/google-chrome",
      "/opt/google/chrome/chrome",
    ],
  },
  {
    id: "chromium",
    name: "Chromium",
    env: process.env.CHROMIUM_PATH,
    exes: ["chrome.exe", "chromium", "chromium-browser"],
    paths: [
      ...windowsPaths(["Chromium\\Application\\chrome.exe"]),
      "/usr/bin/chromium-browser",
      "/usr/bin/chromium",
      "/snap/bin/chromium",
    ],
  },
  {
    id: "brave",
    name: "Brave",
    env: process.env.BRAVE_PATH,
    exes: ["brave.exe", "brave", "brave-browser"],
    paths: [
      ...windowsPaths(["BraveSoftware\\Brave-Browser\\Application\\brave.exe"]),
      "/usr/bin/brave-browser",
      "/usr/bin/brave",
    ],
  },
  {
    id: "vivaldi",
    name: "Vivaldi",
    env: process.env.VIVALDI_PATH,
    exes: ["vivaldi.exe", "vivaldi", "vivaldi-stable"],
    paths: [
      ...windowsPaths(["Vivaldi\\Application\\vivaldi.exe"]),
      "/usr/bin/vivaldi-stable",
      "/usr/bin/vivaldi",
    ],
  },
  {
    id: "opera",
    name: "Opera",
    env: process.env.OPERA_PATH,
    exes: ["opera.exe", "opera"],
    paths: [
      ...windowsPaths([
        "Programs\\Opera\\opera.exe",
        "Programs\\Opera GX\\opera.exe",
        "Opera\\opera.exe",
      ]),
      "/usr/bin/opera",
    ],
  },
];

/** Resolved Thorium executable, or "" when none of the candidates exist. */
export function resolveThorium() {
  return resolveBrowserBinary(THORIUM_CANDIDATES);
}

/**
 * Every installed Chrome-family browser as { id, name, path }.
 *
 * Each browser is resolved independently and the first path not already
 * claimed wins, so one browser's path cannot be audited twice under two names.
 */
/** True when the path's file name is one this browser actually ships. */
function looksLikeBrowser(path, exes) {
  const name = (path.split(/[\\/]/).pop() ?? "").toLowerCase();
  return exes.includes(name);
}

export function resolveChromeFamily() {
  const claimed = new Set();
  const found = [];
  for (const { id, name, env, exes, paths } of CHROME_FAMILY_CANDIDATES) {
    const override = env && looksLikeBrowser(env, exes) ? [env] : [];
    for (const candidate of [...override, ...paths]) {
      const path = resolveBrowserBinary([candidate]);
      if (!path || claimed.has(path)) continue;
      claimed.add(path);
      found.push({ id, name, path });
      break;
    }
  }
  return found;
}

/** True when at least one Chrome-family browser is installed. */
export function hasChromeFamily() {
  return resolveChromeFamily().length > 0;
}

/** True when the Thorium binary exists and is a real executable. */
export function hasThorium() {
  return resolveThorium() !== "";
}

/**
 * Binary for the single-browser checks (perf matrix, Lighthouse matrix):
 * Chrome first, then Chromium, then any other audited family. Never returns a
 * Thorium or Edge path, per the owner's request to stop driving those.
 */
export function resolvePrimaryChromium() {
  return resolveChromeFamily()[0]?.path ?? "";
}
