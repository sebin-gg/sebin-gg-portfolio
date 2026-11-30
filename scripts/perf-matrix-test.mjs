#!/usr/bin/env node
/**
 * Live Performance & Core Web Vitals Matrix Test:
 * Tests LCP, CLS, FCP, TTFB, and Long Tasks under simulated:
 *  - Networks: 4G, 3G, 2G, Slow 2G
 *  - CPU throttling: 1x, 4x (mid-tier), 6x (budget), 20x (extreme low-end)
 *  - Devices: Mobile (390x844) & Desktop (1440x900)
 *  - Routes: / and /blog
 *
 * Usage: node scripts/perf-matrix-test.mjs
 */
import { spawnPnpm } from "./lib/launch-pnpm.mjs";
import { resolveBrowserBinary } from "./lib/browser-binary.mjs";
import { spawn as spawnChild } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer-core";

const root = resolve(import.meta.dirname, "..");
const PORT = 3400;

const BROWSER_PATHS = [
  process.env.THORIUM_PATH,
  process.env.CHROME_PATH,
  // Windows install locations: puppeteer cannot launch a .bat wrapper (spawn
  // EINVAL without a shell), so point at the real binaries only.
  "C:\\Program Files\\Thorium\\Application\\thorium.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/thorium-browser",
  "/usr/bin/thorium",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  join(homedir(), ".local", "bin", "thorium"),
].filter(Boolean);

const executablePath = resolveBrowserBinary(BROWSER_PATHS);

if (!executablePath) {
  console.error("✗ No Chrome/Thorium browser binary found.");
  process.exit(1);
}

if (!existsSync(resolve(root, ".next/BUILD_ID")) && !existsSync(resolve(root, ".next/server"))) {
  console.error("No production build found — please run `pnpm build` first.");
  process.exit(1);
}

const NETWORKS = {
  Unthrottled: { latency: 0, download: -1, upload: -1 },
  "4G": { latency: 20, download: (4 * 1024 * 1024) / 8, upload: (3 * 1024 * 1024) / 8 }, // 4 Mbps
  "3G": { latency: 100, download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8 }, // 1.6 Mbps
  "2G": { latency: 300, download: (450 * 1024) / 8, upload: (150 * 1024) / 8 }, // 450 kbps
  "Slow 2G": { latency: 800, download: (150 * 1024) / 8, upload: (50 * 1024) / 8 }, // 150 kbps
};

// Permutations matrix
const MATRIX = [
  {
    name: "Desktop Unthrottled",
    device: "Desktop",
    width: 1440,
    height: 900,
    network: "Unthrottled",
    cpuSlowdown: 1,
    route: "/",
    lcpLimit: 1200,
    clsLimit: 0.05,
  },
  {
    name: "Desktop 20x CPU Slow 2G",
    device: "Desktop",
    width: 1440,
    height: 900,
    network: "Slow 2G",
    cpuSlowdown: 20,
    route: "/",
    lcpLimit: 7500,
    clsLimit: 0.05,
  },
  {
    name: "Mid-tier Mobile 4G (4x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "4G",
    cpuSlowdown: 4,
    route: "/",
    lcpLimit: 1500,
    clsLimit: 0.05,
  },
  {
    name: "Mid-tier Mobile 3G (4x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "3G",
    cpuSlowdown: 4,
    route: "/",
    lcpLimit: 2500,
    clsLimit: 0.05,
  },
  {
    name: "Budget Mobile 2G (6x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "2G",
    cpuSlowdown: 6,
    route: "/",
    lcpLimit: 4000,
    clsLimit: 0.05,
  },
  {
    name: "Extreme Low-end Slow 2G (20x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "Slow 2G",
    cpuSlowdown: 20,
    route: "/",
    lcpLimit: 7500,
    clsLimit: 0.05,
  },
  {
    name: "Blog Route Low-end 3G (6x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "3G",
    cpuSlowdown: 6,
    route: "/blog",
    lcpLimit: 2500,
    clsLimit: 0.05,
  },
  {
    name: "Blog Route Extreme Slow 2G (20x CPU)",
    device: "Mobile",
    width: 390,
    height: 844,
    network: "Slow 2G",
    cpuSlowdown: 20,
    route: "/blog",
    lcpLimit: 7500,
    clsLimit: 0.05,
  },
];

async function assertPortAvailable(port) {
  for (const host of ["127.0.0.1", "::1"]) {
    await new Promise((resolvePromise, reject) => {
      const probe = createServer();
      probe.once("error", reject);
      probe.listen({ host, port, exclusive: true }, () => {
        probe.close((error) => (error ? reject(error) : resolvePromise()));
      });
    }).catch((error) => {
      if (error.code === "EADDRINUSE") {
        throw new Error(`Port ${port} is already in use; refusing to reuse an existing server.`);
      }
      if (
        host === "::1" &&
        ["EADDRNOTAVAIL", "EAFNOSUPPORT", "EPROTONOSUPPORT"].includes(error.code)
      ) {
        return;
      }
      throw error;
    });
  }
}

function throwIfServerExited(serverState) {
  if (serverState.spawnError) {
    throw new Error(`Could not start pnpm server: ${serverState.spawnError.message}`);
  }
  if (serverState.exit) {
    const { code, signal } = serverState.exit;
    throw new Error(
      `pnpm start exited before port ${PORT} became ready (code ${code ?? "null"}, signal ${signal ?? "none"}). The server may have failed to bind.`,
    );
  }
}

async function waitForServer(url, serverState, tries = 60) {
  for (let i = 0; i < tries; i++) {
    throwIfServerExited(serverState);
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(1000) });
    } catch {
      /* not up yet */
    }
    throwIfServerExited(serverState);
    if (response?.ok) {
      // Give pnpm time to report an EADDRINUSE race after the initial probe.
      await new Promise((r) => setTimeout(r, 100));
      throwIfServerExited(serverState);
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server failed to start on port " + PORT);
}

async function stopServerTree(server) {
  if (!server.pid) return;

  if (process.platform === "win32") {
    const taskkill = spawnChild(
      join(process.env.SystemRoot ?? "C:\\Windows", "System32", "taskkill.exe"),
      ["/PID", String(server.pid), "/T", "/F"],
      { stdio: "ignore", windowsHide: true },
    );
    const code = await new Promise((resolvePromise) => {
      taskkill.once("error", () => resolvePromise(null));
      taskkill.once("close", resolvePromise);
    });
    if (code !== 0 && server.exitCode === null && server.signalCode === null) {
      throw new Error(`Failed to stop pnpm/Next process tree (taskkill exit code ${code}).`);
    }
    return;
  }

  try {
    process.kill(-server.pid, "SIGTERM");
  } catch (error) {
    if (error.code === "ESRCH") return;
    throw error;
  }
  await new Promise((r) => setTimeout(r, 250));
  try {
    process.kill(-server.pid, "SIGKILL");
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
}

await assertPortAvailable(PORT);
const server = spawnPnpm(["start", "--port", String(PORT)], {
  cwd: root,
  detached: process.platform !== "win32",
  stdio: "ignore",
  windowsHide: true,
});
const serverState = { spawnError: null, exit: null };
server.once("error", (error) => {
  serverState.spawnError = error;
});
server.once("exit", (code, signal) => {
  serverState.exit = { code, signal };
});
let browser;

try {
  const base = `http://127.0.0.1:${PORT}`;
  await waitForServer(base, serverState);

  console.log(`\n================================================================================`);
  console.log(`  Live Performance Matrix (Network Throttling + CPU Slowdown Permutations)`);
  console.log(`  Browser: ${executablePath}`);
  console.log(`================================================================================\n`);

  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const results = [];
  let allPassed = true;

  for (const config of MATRIX) {
    const page = await browser.newPage();
    await page.setViewport({ width: config.width, height: config.height });

    // Attach CDP session for network & CPU throttling
    const client = await page.createCDPSession();
    await client.send("Network.enable");

    const net = NETWORKS[config.network];
    if (net.download > 0) {
      await client.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: net.latency,
        downloadThroughput: net.download,
        uploadThroughput: net.upload,
      });
    }

    if (config.cpuSlowdown > 1) {
      await client.send("Emulation.setCPUThrottlingRate", { rate: config.cpuSlowdown });
    }

    // Install Web Vitals listeners before page loads
    await page.evaluateOnNewDocument(() => {
      window.__vitals = { lcp: 0, cls: 0, fcp: 0, longTasksDuration: 0, longTasksCount: 0 };

      new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          window.__vitals.lcp = Math.round(entry.startTime);
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });

      new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__vitals.cls += entry.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });

      new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.name === "first-contentful-paint") {
            window.__vitals.fcp = Math.round(entry.startTime);
          }
        }
      }).observe({ type: "paint", buffered: true });

      try {
        new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            window.__vitals.longTasksCount++;
            window.__vitals.longTasksDuration += Math.round(entry.duration);
          }
        }).observe({ type: "longtask", buffered: true });
      } catch {
        /* longtask observer may not be available on all engines */
      }
    });

    const targetUrl = `${base}${config.route}`;
    // Idle-deferred widgets can fetch after the LCP paint, so networkidle0 can
    // time out on Slow 2G without improving the Web Vitals measurement.
    await page.goto(targetUrl, { waitUntil: "load", timeout: 30000 });

    await page.evaluate(() => document.fonts.ready);

    // Allow any trailing observations to settle
    await new Promise((r) => setTimeout(r, 200));

    const vitals = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const ttfb = nav ? Math.round(nav.responseStart) : 0;
      return {
        ...window.__vitals,
        ttfb,
        cls: Number(window.__vitals.cls.toFixed(4)),
      };
    });

    // If LCP wasn't recorded explicitly, fall back to FCP
    if (!vitals.lcp && vitals.fcp) {
      vitals.lcp = vitals.fcp;
    }

    const clsPassed = vitals.cls <= config.clsLimit;
    const lcpPassed = vitals.lcp <= config.lcpLimit;
    const passed = clsPassed && lcpPassed;

    if (!passed) {
      allPassed = false;
    }

    results.push({
      profile: config.name,
      route: config.route,
      network: config.network,
      cpu: `${config.cpuSlowdown}x`,
      ttfb: `${vitals.ttfb}ms`,
      fcp: `${vitals.fcp}ms`,
      lcp: `${vitals.lcp}ms (lim ${config.lcpLimit}ms)`,
      cls: `${vitals.cls} (lim ${config.clsLimit})`,
      longTasks: `${vitals.longTasksCount} (${vitals.longTasksDuration}ms)`,
      status: passed ? "✔ PASS" : "✗ FAIL",
    });

    await page.close();
  }

  await browser.close();
  browser = undefined;

  // Print results table
  console.table(results);

  if (!allPassed) {
    console.error("\n✗ Performance matrix assertion failed! One or more tests exceeded limits.\n");
    process.exitCode = 1;
  } else {
    console.log(
      "\n✔ All performance matrix tests passed! LCP and CLS strictly within budget across all permutations.\n",
    );
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await stopServerTree(server);
  }
}
