<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project conventions

Static-first personal portfolio on Next.js 16 (App Router) + TypeScript + Tailwind v4. Content
comes from the résumé in `docs/` and the GitHub profile. Single page + a "blog coming soon" route.

## Branch hygiene (required)

Merged branches are deleted in the same task that merges them — never accumulated.

- **Before creating a branch or PR**, sweep and delete stale ones first:
  ```bash
  git fetch --all --prune
  gh pr list --state all --head <branch> --json number,state   # MERGED -> candidate
  git ls-remote --heads origin <branch> | wc -l                # 0 -> remote already gone
  ```
- **After a PR merges**, delete both halves immediately:
  ```bash
  git push origin --delete <branch>
  git branch -d <branch>
  ```
  Or pass `--delete-branch` to `gh pr merge`.
- **Squash merges make ancestry checks lie.** After a squash merge,
  `git merge-base --is-ancestor <branch> origin/main` returns false and
  `git cherry` is unreliable, even though the work landed. Verify by content:
  ```bash
  git diff origin/main <branch> -- <files-the-branch-authored>   # empty = in main
  ```
- **Never delete**: `main`, a branch with an `OPEN` PR, or a branch whose content
  genuinely differs from `main`. Ask the user when unsure.

## Commands (pnpm)

- `pnpm dev` — dev server on :3000
- `pnpm verify:fast` — **default inner loop while iterating:** lint + typecheck →
  build + format:check + unit (no coverage), in parallel lanes; typecheck and
  build are serialized on one lane because both touch `.next`. Browser/perf
  checks excluded.
- `pnpm test:e2e:chrome` — browser loop (chromium only, still builds + serves).
  Full matrix (`test:e2e:local`, `test:e2e`) and `check:all` run once pre-PR.
- `pnpm check:all` — full local quality gate (static gates ∥ unit+build+browsers ∥ CRAP → e2e → terminal/thorium)
- `pnpm test:unit:fast` / `pnpm test:e2e:local` — fast loops (no coverage; chromium+firefox+mobile, no WebKit)
- `pnpm test:unit` / `pnpm test:e2e` / `pnpm test:mutation` — Vitest / Playwright / Stryker
- `pnpm perf:audit` — lhci budgets + floors (slow-4G mobile) against a server on :3100
- `pnpm perf:quick` — 8-run Lighthouse subset for local loops (full 288-run `perf:matrix` is nightly CI)
- `pnpm test:perf` — live Core Web Vitals matrix (real CDP network + CPU throttling)
- `pnpm check:safari` / `check:firefox` / `check:terminal` / `check:browsers` — engine-specific checks
- `node scripts/visual-check.mjs` — screenshots into `docs/screenshots/` + overflow check

`main` is branch-protected: land changes via PRs (9 required checks), never direct push.

## Agent inner loop (read this before iterating)

Commands are listed in the table above; this section only adds what the table
does not say.

1. Never run bare `playwright test`: the config reuses any server already on
   :3100, so a stale build serves old code and failures lie. Always go through
   the pnpm e2e scripts (they build first); if results look stale, kill :3100
   and re-run.
2. Test strings in non-English scripts must come from `getDictionary(...)`,
   never as literals — cspell runs strict and flags them.
3. The unslop scanner is English-only; translated dictionaries are out of its
   scope, English copy is in scope.
4. Git Bash mangles a lone `/` CLI argument into a Windows path
   (`C:/Program Files/Git/`), so slash-leading args to the `.mjs` scripts die
   (seen: perf-matrix `--routes /`). Same command-gotcha class as item 1 — run
   such commands with `MSYS_NO_PATHCONV=1`.

## Agent skills (use these when working here)

Skills live in `.agents/skills/` and are locked by hash in `skills-lock.json` (version 1;
current hashes: `caveman` c4d7354b…, `unslop` 5ce98681…). Load the skill via the `skill`
tool before relying on it. The ones this repo expects:

1. **`caveman`** — terse replies. Default mode for agents working in this repo:
   compressed output, technical substance intact, no filler. `/caveman off` ends it.
2. **`unslop`** — run an audit pass before and after touching any user-visible copy
   (site text, blog copy, accessibility statement, llms.txt). The site has a strict
   human-voice rule; the scanner in `.agents/skills/unslop/scripts/` reports AI tells.

The summaries above are derived from each SKILL.md; when a skill's SKILL.md changes,
`skills-lock.json` records the new hash — update the summary in the same PR so the
two cannot drift (see rule 10).

Copy conventions go together with rule 2: content lives in `src/lib/site.ts`, keep
it human-voiced, typographic apostrophes only.

## Rules

1. **Performance is a feature.** Keep this site static-first and lean for ~2G/3G. The only image
   exception is Sebin's hero portrait (`public/images/sebin-hero-cover.webp`,
   `next/image` with `preload`). Do not add other images, client-side libraries,
   analytics, or heavy JS. The sole analytics exception is the owner-requested Microsoft
   Clarity tag (`src/lib/clarity.ts`, PR #135): server-rendered inline bootstrap, production
   host only, terminal panel masked — any further analytics still requires the same explicit
   owner sign-off. New interactive UI = tiny isolated client component only. Self-host fonts,
   never a CDN link: Latin faces use `next/font`, and the two Indic faces are
   declared as `@font-face` from `public/fonts` because `next/font` hoists every
   face it declares into every route's preload list — which put both Noto files
   on the English routes and broke the Slow 2G LCP budget. Keep the Indic
   `@font-face` rules and their per-locale preload in step; see
   `src/app/(root)/globals.css` and `src/app/[locale]/layout.tsx`.
2. **Content lives in `src/lib/site.ts`.** Copy, links, projects, experience — update data there,
   not inside components. Keep copy human-voiced (no AI tells), with typographic apostrophes —
   the unslop skill's `references/core-contract.md` (`.agents/skills/unslop/`) is the standard
   these words refer to; run its audit pass before and after touching user-visible copy. For semantic
   code navigation, use Serena for symbol/reference lookup, cross-file analysis, and larger refactors
   when Serena MCP is configured for this checkout; use repository search for small text, workflow,
   and documentation changes. If Serena is unavailable, continue with available tools.
3. **Dark mode is class-based** (`.dark` on `<html>`) and **dark is the default** — light only
   when the user explicitly stored `theme=light`. `src/lib/theme.ts` is the single source of
   truth for this logic: the inline no-FOUC script and the toggle both read their behavior from
   it and must never hard-code their own copy of it.
4. **Quality gates must stay green:** ESLint complexity cap ≤ 4 (`src/**`), Prettier, strict
   TypeScript, coverage ≥ 85 % lines on lib+components, Stryker break threshold 60 %,
   Lighthouse perf ≥ 85 on a median of 3 runs. New code ships with tests.
5. **Semantics/a11y:** real `<button>`/`<nav>`/`<dl>` elements, aria labels, keyboard focus rings,
   `prefers-reduced-motion` respected (see `globals.css`). No `target="_blank"` without
   `rel="noopener noreferrer"`. No ASCII apostrophes in JSX text.
6. **Don't put the phone number on the page.** It stays in the résumé PDF only.
7. **Supported locales are English, Hindi and Malayalam — nothing else.** Do not
   add, suggest or scaffold any other translation (no Tamil, Spanish, French,
   German, or others). Site copy for these three lives in `src/lib/i18n/` and
   stays in sync via `gt translate` (see README Translations).
8. Tailwind v4: theme tokens are CSS vars in `globals.css` mapped via `@theme inline`; use the
   semantic utilities (`bg-canvas`, `text-ink-soft`, `border-line`, `text-accent`, …) rather than
   raw palette classes.
9. **PR lifecycle (repeat until merge).** After opening a PR, post `@coderabbitai review`
   as a PR comment and wait (it covers only what changed, so it costs less than
   `@coderabbitai full review` — reserve `@coderabbitai full review` for after a
   rebase, and always keep the `@coderabbitai` prefix; the bare phrase `full
review` does not trigger a run; post
   `@coderabbitai resume` if reviews are paused). Then wait for every enabled
   reviewer (CodeRabbit, SonarCloud, Sourcery, Greptile, DeepSource — unavailable bots never block). Address all findings in one batched push, then wait for the
   next review round. A finding is valid = reproducible in this repo or a real future bug:
   fix those; reply with a reason and resolve the rest. Re-trigger
   at most once per round of findings — the free plan rate-limits reviews and
   auto-pauses after 5 reviewed commits, so if credits are exhausted, note it on
   the PR and move on. A PR is not done until CodeRabbit has reviewed, the
   SonarCloud check is green, and all review threads are resolved. If the branch
   falls behind `main`, update it via the PR update-branch action and let CI
   re-run before merging. Merge only when every required check is green and no open
   threads remain. Auto-merge is disabled on this repo, so merge explicitly
   (`gh pr merge --merge`). Close superseded PRs (e.g. an older Dependabot group
   update replaced by a newer one) instead of fixing them.
   Once CodeRabbit's hourly allowance runs out it stops emitting review states, so
   `reviewDecision` can stay `CHANGES_REQUESTED` on a commit several pushes behind
   HEAD even with every finding fixed. Do not dismiss such a review by hand — the
   `Clear stale reviews` workflow re-asserts the gate from evidence and dismisses
   only when the reviewed commit is behind HEAD, every CodeRabbit thread is
   resolved, and every required check is green on the current head. Push normally
   and let it run; if it reports what it is waiting on, fix that instead.
10. **Prompt files are maintained like code.** No addition to `AGENTS.md` (or a skill
    summary) without naming the rule it replaces, folds into, or deletes — additions
    must not be purely additive. Rewrite and consolidate when rules overlap; review this
    file end to end at least once a quarter (or fold into the `check:all` pre-PR
    ritual). A PR whose diff changes a rule here must state the agent-behavior delta in
    the PR body — prompt changes are product changes.
