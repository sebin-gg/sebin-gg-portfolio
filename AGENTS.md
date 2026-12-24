<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project conventions
Static-first personal portfolio: Next.js 16 (App Router), TypeScript, Tailwind v4. Content comes
from the résumé in `docs/` and the GitHub profile.

## Branch hygiene (required)
Delete merged branches in the same task that merges them.

- Before creating a branch or PR, sweep stale ones:
  ```bash
  git fetch --all --prune
  gh pr list --state all --head <branch> --json number,state   # MERGED -> candidate
  git ls-remote --heads origin <branch> | wc -l                # 0 -> remote already gone
  ```
- After a merge: `git push origin --delete <branch>` and `git branch -d <branch>`
  (or `gh pr merge --delete-branch`).
- After a squash merge, ancestry checks and `git cherry` are unreliable. Verify by content:
  `git diff origin/main <branch> -- <files-the-branch-authored>` (empty = in main).
- Never delete `main`, a branch with an `OPEN` PR, or one whose content differs from `main`.
  Ask when unsure.

## Commands (pnpm)
`main` is branch-protected: land changes via PRs (9 required checks), never direct push.

- `pnpm dev`: dev server on :3000
- `pnpm verify:fast`: **default inner loop.** Lint, typecheck, build, format:check, unit (no
  coverage). No browser or perf checks.
- `pnpm test:e2e:chrome`: chromium-only browser loop (builds and serves)
- `pnpm test:unit:fast` / `pnpm test:e2e:local`: fast loops (no coverage; chromium, firefox,
  mobile; no WebKit)
- `pnpm check:all`: full local gate. Run it and the full matrix (`test:e2e:local`, `test:e2e`)
  once, before the PR.
- `pnpm test:unit` / `test:e2e` / `test:mutation`: Vitest / Playwright / Stryker
- `pnpm perf:audit`: lhci budgets (slow-4G mobile) against a server on :3100
- `pnpm perf:quick`: 8-run Lighthouse subset (full `perf:matrix` is nightly CI)
- `pnpm test:perf`: live Core Web Vitals matrix
- `pnpm check:safari` / `check:firefox` / `check:terminal` / `check:browsers`
- `node scripts/visual-check.mjs`: screenshots to `docs/screenshots/` plus overflow check

## Agent inner loop
1. Never run bare `playwright test`: it reuses any server on :3100, so stale builds give false
   results. Use the pnpm e2e scripts; if still stale, kill :3100 and re-run.
2. Non-English test strings come from `getDictionary(...)`, never literals (cspell is strict).
3. The unslop scanner checks English only.
4. Git Bash turns a lone `/` argument into a Windows path. Run such commands (e.g. `--routes /`)
   with `MSYS_NO_PATHCONV=1`.

## Agent skills
Skills live in `.agents/skills/`
1. **`caveman`**: default reply mode here. Terse, technical substance intact. `cave off`
   ends it.
2. **`unslop`**: audit before and after touching user-visible copy (site text, blog,
   accessibility statement, llms.txt). Scanner in `.agents/skills/unslop/scripts/`.

If a `SKILL.md` changes, update its summary here in the same PR (see rule 10).

## Rules
1. **Performance is a feature.** Static-first and lean for 2G/3G.
   - No images except the hero portrait (`public/images/sebin-hero-cover.webp`, `next/image`
     with `preload`). No client-side libraries, analytics or heavy JS.
   - Sole analytics exception:  Microsoft Clarity tag (`src/lib/clarity.ts`,
     PR #135): server-rendered inline bootstrap, production host only, terminal panel masked.
     Any further analytics needs explicit owner sign-off.
   - Self-host fonts, never a CDN link. Latin faces use `next/font`; the two Indic faces are
     `@font-face` from `public/fonts` (`next/font` preloads them on every route and broke the
     Slow 2G LCP budget). Keep those rules and per-locale preload in step:
     `src/app/(root)/globals.css`, `src/app/[locale]/layout.tsx`.
2. **Content lives in `src/lib/site.ts`** (copy, links, projects, experience), not in
   components. Keep copy human-voiced with typographic apostrophes, per
   `.agents/skills/unslop/references/core-contract.md`. Use Serena (if configured) for symbol
   lookup, cross-file analysis and larger refactors; plain search otherwise.
3. **Dark mode is class-based** (`.dark` on `<html>`) and default; light only if the user stored
   `theme=light`. `src/lib/theme.ts` is the single source of truth for the no-FOUC script and
   toggle; never duplicate its logic.
4. **Quality gates stay green:** ESLint complexity ≤ 4 (`src/**`), Prettier, strict TypeScript,
   coverage ≥ 85 % lines on lib and components, Stryker break 60 %, Lighthouse perf ≥ 85
   (median of 3). New code ships with tests.
5. **Semantics/a11y:** real `<button>`/`<nav>`/`<dl>`, aria labels, focus rings,
   `prefers-reduced-motion` (see `globals.css`). `target="_blank"` needs
   `rel="noopener noreferrer"`. No ASCII apostrophes in JSX text.
6. **No phone number on the page.** Résumé PDF only.
7. **Locales: English, Hindi, Malayalam only.** Do not add, suggest or scaffold others. Copy is
   in `src/lib/i18n/`, synced with `gt translate` (see README Translations).
8. **Tailwind v4:** theme tokens are CSS vars in `globals.css` mapped via `@theme inline`. Use
   semantic utilities (`bg-canvas`, `text-ink-soft`, `border-line`, `text-accent`), not raw
   palette classes.
9. **PR lifecycle (repeat until merge).**
   - Comment `@coderabbitai review` and wait. Use `@coderabbitai full review` only after a
     rebase (the prefix is required); `@coderabbitai resume` if paused.
   - Wait for enabled reviewers (CodeRabbit, SonarCloud, Sourcery, Greptile, DeepSource;
     unavailable bots never block). Fix all findings in one batched push. Valid findings are
     reproducible here or describe a real future bug; otherwise reply with a reason and resolve.
   - Re-trigger at most once per round (free plan rate-limits, auto-pauses after 5 reviewed
     commits). If credits run out, note it on the PR and move on.
   - Done only when CodeRabbit has reviewed, SonarCloud is green and all threads are resolved.
     If behind `main`, use update-branch and let CI re-run.
   - Merge only with every required check green and no open threads: `gh pr merge --merge`
     (auto-merge is off). Close superseded PRs.
   - Stale `CHANGES_REQUESTED` after CodeRabbit's allowance runs out: never dismiss by hand.
     Push and let the `Clear stale reviews` workflow handle it, or fix what it reports.
10. **Prompt files are maintained like code.** Every addition to `AGENTS.md` (or a skill
    summary) names the rule it replaces, folds into, or deletes. Consolidate overlaps; review
    end to end quarterly (or in the `check:all` pre-PR ritual). A PR changing a rule states the
    agent-behavior delta in its body.
