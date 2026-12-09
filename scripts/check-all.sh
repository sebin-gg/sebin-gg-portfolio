#!/usr/bin/env bash
# Full local quality gate — the same checks CI runs, minus the slow extras
# (mutation testing and Lighthouse live in their own workflows).
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

# Per-invocation log dir so concurrent runs never share/truncate logs.
LOGDIR="$(mktemp -d "${TMPDIR:-/tmp}/check-all.XXXXXX")"
trap 'rm -rf "$LOGDIR"' EXIT

step() {
  local label=$1
  echo
  echo "==========================================================="
  echo "  $label"
  echo "==========================================================="
}

fail() {
  local where=$1
  echo
  echo "✗ FAILED at: $where"
  exit 1
}

step "Lint + typecheck + format (parallel, independent)"
pnpm lint >"$LOGDIR/lint.log" 2>&1 & lint_pid=$!
pnpm typecheck >"$LOGDIR/typecheck.log" 2>&1 & typecheck_pid=$!
pnpm format:check >"$LOGDIR/format.log" 2>&1 & format_pid=$!

parallel_failed=""
wait "$lint_pid" || parallel_failed="${parallel_failed} lint"
wait "$typecheck_pid" || parallel_failed="${parallel_failed} typecheck"
wait "$format_pid" || parallel_failed="${parallel_failed} format"
if [[ -n "$parallel_failed" ]]; then
  for job in $parallel_failed; do
    echo "--- $job failed, tail of $LOGDIR/$job.log:"
    tail -30 "$LOGDIR/$job.log"
  done
  fail "parallel gates:$parallel_failed"
fi
echo "✔ lint, typecheck and format all passed."

step "Unit tests + build + browsers (parallel, independent)"
pnpm test:unit >"$LOGDIR/unit.log" 2>&1 & unit_pid=$!
pnpm build >"$LOGDIR/build.log" 2>&1 & build_pid=$!
pnpm exec playwright install chromium firefox webkit >"$LOGDIR/playwright-install.log" 2>&1 & pw_pid=$!

parallel_failed=""
wait "$unit_pid" || parallel_failed="${parallel_failed} unit"
wait "$build_pid" || parallel_failed="${parallel_failed} build"
wait "$pw_pid" || parallel_failed="${parallel_failed} playwright-install"
if [[ -n "$parallel_failed" ]]; then
  for job in $parallel_failed; do
    echo "--- $job failed, tail of $LOGDIR/$job.log:"
    tail -30 "$LOGDIR/$job.log"
  done
  fail "parallel build:$parallel_failed"
fi
echo "✔ unit tests, build and browser install all passed."

step "CRAP gate (< 6, uses unit coverage above)"
pnpm crap:gate || fail "pnpm crap:gate"

# Run the perf matrix while the host is still relatively quiet (before the
# heavier e2e / browser sweeps), so 20x CPU throttling is less affected by
# host contention.
step "Core Web Vitals Matrix (4G/3G/2G/Slow 2G + 20x CPU throttling)"
pnpm test:perf || fail "pnpm test:perf"

step "E2E tests (Playwright: chromium/firefox/webkit/mobile)"
pnpm test:e2e || fail "pnpm test:e2e"

# Real Safari engine already runs in Playwright WebKit above; Firefox too.
# These dedicated runners exist for `pnpm check:safari` / `pnpm check:firefox`.

if command -v lynx >/dev/null 2>&1 || command -v w3m >/dev/null 2>&1 || command -v links >/dev/null 2>&1; then
  step "Terminal browsers (lynx/w3m no-JS content check)"
  pnpm check:terminal || fail "pnpm check:terminal"
else
  echo "! lynx/w3m/links not installed — skipping terminal browser check"
fi

# Chrome-family discovery sweep: only when another engine actually exists
# locally (otherwise chromium e2e above already covered it). Discovery, not
# `command -v`: Windows installers put no launcher on PATH, so name lookups
# reported "none" for browsers that were installed. Thorium and Edge are out
# of the sweep on request; `pnpm check:thorium` stays as a manual one-off.
if CHROME_FAMILY=$(node scripts/browser-availability.mjs chrome-family 2>/dev/null); then
  step "Chrome-family sweep (puppeteer-core discovery)"
  echo "$CHROME_FAMILY" | while read -r id path; do echo "  found: $id ($path)"; done
  # Vivaldi is left out by default: its built-in extension throws "Could not
  # establish connection" as a page error, which the audit counts as a failure.
  # Override with BROWSERS=chrome,vivaldi to include it.
  BROWSERS="${BROWSERS:-chrome,chromium,brave,opera}" pnpm check:browsers || fail "pnpm check:browsers"
else
  echo "! No Chrome-family browser found — skipping Chrome-family sweep"
fi

echo
echo "✔ All checks passed."
