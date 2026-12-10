# WP-329 Dynamic Samuel Visual States and Noir Scenes in Protected Query Lab

## Objective

Restore dynamic Samuel mentor expressions and contextual noir scene artwork in the protected student Query Lab (`StudentQueryLab.tsx` and `ProtectedCasePresentation.tsx`), driven strictly from server-owned attempt snapshots and query/logging/verification feedback without reintroducing legacy client-side progression authority.

## Scope

### In Scope
- Add a pure, deterministic presentation helper (either colocated in `apps/web/src/components/student/ProtectedCasePresentation.tsx` or a small dedicated helper `apps/web/src/components/student/protectedVisualState.ts`) that derives:
  - `samuelVisualState` (`"neutral" | "skeptical" | "confirmed" | "breakthrough" | "lead-unlocked"`) and its matching already-bundled avatar asset from `apps/web/src/assets/avatars/`.
  - `momentumModifier` (matching existing CSS modifiers on `.student-case-header` in `apps/web/src/styles.css`).
  - Contextual `studentScene` (`visual`, `imageSrc`, and descriptive `alt`) selected from the already-bundled noir scene assets in `apps/web/src/assets/scenes/` based on active view (`briefing`, `workbench`, `case-board`), attempt completion/progress state, and latest feedback category (`blocked`/error/no-match -> skeptical/misfire; clue logged/step proved -> confirmed/lead-unlocked; verification milestone or case closed -> breakthrough).
- Update `ProtectedCaseHeader` in `apps/web/src/components/student/ProtectedCasePresentation.tsx` to accept `samuelVisualState` and `momentumModifier` as props instead of hardcoding `"neutral"` and `"building"`.
- Update `StudentQueryLab.tsx` to pass the derived avatar, visual state, momentum modifier, and contextual scene into `ProtectedCaseHeader`.
- Add focused unit tests in `apps/web/src/components/student/StudentQueryLab.test.tsx` verifying visual state transitions across briefing, idle workbench, SQL error/blocked misfire, clue logged/step advanced, evidence board review, and completed case states, plus spoiler-free `alt` text.
- **Simplicity Check:** Reuses existing image assets in `apps/web/src/assets/` and existing `.samuel-avatar--*` / `.noir-scene-frame--*` CSS rules in `apps/web/src/styles.css`. Adds no new dependencies, no new bitmap assets, and no backend API changes.

### Out of Scope
- Importing or reusing legacy `useStudentCaseState.ts`, `studentCase.ts`, or `features/samuelReactions/` milestone authority.
- Changing backend API response contracts, progression logic, SQL validation, or database scripts.
- Modifying case completion award dialogs (owned by Codex's in-progress WP-326 on `planning/release-and-distribution`).
- Adding new image assets, third-party animation libraries, or runtime AI behavior.

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`, WP-318, WP-319, WP-320) modified `App.tsx`, `StudentQueryLab.tsx`, `ProtectedCasePresentation.tsx`, and `styles.css`. Source files were inspected directly.
- Analysis performed: Recommended tier (shared student presentation components). Inspected `apps/web/src/components/student/StudentQueryLab.tsx`, `apps/web/src/components/student/ProtectedCasePresentation.tsx`, `apps/web/src/components/student/StudentQueryLab.test.tsx`, `apps/web/src/assets/avatars/`, and `apps/web/src/assets/scenes/`.

### Affected Architecture
- Layers: React presentation layer (`apps/web/src/components/student/`), CSS styling (`apps/web/src/styles.css` only if a modifier class needs adjustment), frontend unit tests.
- Primary files/components:
  - `apps/web/src/components/student/ProtectedCasePresentation.tsx` (`ProtectedCaseHeader` lines 7–111)
  - `apps/web/src/components/student/StudentQueryLab.tsx` (lines 7–11, 157–158)
  - `apps/web/src/components/student/protectedVisualState.ts` (optional pure helper if it improves clarity/testability)
- Upstream consumers: `apps/web/src/App.tsx` (renders `<StudentQueryLab>`), `apps/web/src/components/student/StudentQueryLab.test.tsx`.
- Downstream dependencies: Existing static assets under `apps/web/src/assets/avatars/` (`avatar-samuel-mentor-neutral.png`, `avatar-samuel-skeptical-misread.png`, `avatar-samuel-confirmed-clue.png`, `avatar-samuel-lead-unlocked.png`, `avatar-samuel-breakthrough-discovered.png`) and `apps/web/src/assets/scenes/` (`scene-samuel-briefing-desk.png`, `scene-crime-ledger.png`, `scene-records-vault.png`, `scene-misfire.png`, `scene-breakthrough.png`, `scene-samuel-evidence-board-review.png`, `scene-murder-board.png`).

### Regression Surface
- Related tests:
  - `apps/web/src/components/student/StudentQueryLab.test.tsx`
  - `apps/web/src/App.test.tsx`
  - `apps/web/tests/browser/case-001-full-resolution.spec.ts`
  - `apps/web/tests/browser/case-001-live-smoke.spec.ts`
  - `apps/web/tests/browser/reading-size.spec.ts`
- User workflows: Case 001 and Case 004 briefing, query execution, SQL syntax/safety errors, clue logging, evidence board review, theory check, case completion, reload/resume, reduced motion, enlarged reading size (100%–200%), narrow/mobile viewports.
- Security/data boundaries: Visual states and image `alt` text must never reveal hidden suspect names, future step goals, or unconfirmed answers. No client-side milestone flags or localStorage state may drive progression.

### Graph Update Decision
- Regeneration required: Yes, if `protectedVisualState.ts` is added or component imports change (and baseline `c49b1f3` already has cumulative structural drift).
- Rationale: Include the four tracked graph artifacts in `Allowed:` so they can be refreshed cleanly on the implementation branch before audit; if no new module is added and only local prop wiring changes, record whether refresh was performed or deferred.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-329-protected-dynamic-samuel-and-scenes.md`
- `apps/web/src/components/student/ProtectedCasePresentation.tsx`
- `apps/web/src/components/student/StudentQueryLab.tsx`
- `apps/web/src/components/student/protectedVisualState.ts`
- `apps/web/src/components/student/StudentQueryLab.test.tsx`
- `apps/web/src/styles.css`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-329-dynamic-samuel-scenes`)
- `apps/api/**`
- `database/**`
- `apps/web/src/useStudentCaseState.ts`
- `apps/web/src/studentCase.ts`
- `apps/web/src/studentCase001.ts`
- `apps/web/src/assets/**`
- `package.json`, `package-lock.json`, `apps/web/package.json`

## Constraints

- **AGY Branch Ownership:** `main` is owned by Codex agents. Implement, test, and audit this work package in AGY on a dedicated branch (recommended: `agy/wp-329-dynamic-samuel-scenes`) branched from reviewed `main`. Note: Codex has uncommitted edits to `StudentQueryLab.tsx` and `styles.css` on `planning/release-and-distribution` (WP-325/326/327); keep diffs modular and minimal to simplify eventual merge/rebase.
- Visual state selection must be 100% pure and derived from server-owned `AttemptSnapshot`, `selectedView`, and current query/log feedback (`result`, `feedback`, `feedbackTone`, `c.error`). Never infer or mutate case progression from visual state.
- All avatar and scene `alt` text must remain concise, accessible, and strictly spoiler-free across all cases (case-neutral, no Case 001/004 hardcoded plot spoilers).
- Preserve `prefers-reduced-motion` safety, stable header grid layout (`data-stable-shell="student-case-header"`), and responsive/enlarged reading-size readability (100%–200%).
- Reuse only assets already committed in `apps/web/src/assets/avatars/` and `apps/web/src/assets/scenes/`.

## Required Behavior

- `ProtectedCaseHeader` accepts optional or explicit `samuelVisualState` (defaulting to `"neutral"`) and `momentumModifier` (defaulting to `"building"`) and applies `.samuel-avatar--${samuelVisualState}` and `.student-case-header--${momentumModifier}`.
- Deterministic visual mapping in `StudentQueryLab`:
  - **Briefing view (`selectedView === "briefing"`):** Neutral Samuel (`avatar-samuel-mentor-neutral.png`) and briefing scene (`scene-samuel-briefing-desk.png` or case landing scene fallback).
  - **Completed case (`status === "completed"`):** Breakthrough Samuel (`avatar-samuel-breakthrough-discovered.png`) and breakthrough/evidence-review scene (`scene-breakthrough.png` or `scene-samuel-evidence-board-review.png`).
  - **Error / Blocked query / Rejected log (`c.error`, `!result.success`, or `result.feedback.severity === "error"`):** Skeptical Samuel (`avatar-samuel-skeptical-misread.png`) and misfire scene (`scene-misfire.png`).
  - **Clue logged / Step proved (`feedbackTone === "success"` or `result.feedback.evidence === "proved"` or `"ready-to-log"`):** Confirmed or lead-unlocked Samuel (`avatar-samuel-confirmed-clue.png` / `avatar-samuel-lead-unlocked.png`) and records-vault/breakthrough scene (`scene-records-vault.png` / `scene-breakthrough.png`).
  - **Evidence Board view (`selectedView === "case-board"`):** Evidence-review scene (`scene-samuel-evidence-board-review.png` or `scene-murder-board.png` when `task.completionMode === "verify"`), with Samuel expression reflecting progress or verification readiness.
  - **Default active workbench (`selectedView === "workbench"`):** Neutral Samuel (`avatar-samuel-mentor-neutral.png`) and `scene-crime-ledger.png` (or `scene-records-vault.png` once progress > 0).
- Switching attempts or cases resets transient error/feedback visual states cleanly so a prior attempt's misfire does not carry over.

## Acceptance Criteria

- [ ] `ProtectedCaseHeader` no longer hardcodes `samuelVisualState = "neutral"` or `momentumModifier = "building"`; it renders the passed state classes cleanly.
- [ ] `StudentQueryLab` dynamically updates Samuel's avatar image, avatar visual-state modifier class, and noir scene image across briefing, active workbench, blocked/failed query, logged clue/step progress, evidence board / verify theory, and completed case states.
- [ ] Switching attempts or cases resets transient feedback visual state without stale reactions leaking across attempts.
- [ ] All rendered `alt` texts and CSS classes are case-neutral and contain zero spoilers or hidden identifiers.
- [ ] Focused unit tests in `StudentQueryLab.test.tsx` cover each visual state transition and pass; `npm run build` / web TypeScript typecheck pass cleanly.
- [ ] No files outside `Allowed:` were modified, and `main` was untouched.

## Code Prompt

Implement WP-329 on dedicated AGY branch `agy/wp-329-dynamic-samuel-scenes` (branched from reviewed `main`).

Scope:
- Modify only the files listed under `Allowed:`.
- Add deterministic, server-snapshot-driven Samuel visual-state and noir-scene selection for the protected Query Lab using existing assets under `apps/web/src/assets/avatars/` and `apps/web/src/assets/scenes/`.
- Pass `samuelVisualState` and `momentumModifier` into `ProtectedCaseHeader` in `ProtectedCasePresentation.tsx`.
- Add focused tests in `StudentQueryLab.test.tsx` covering briefing, active workbench, SQL error/blocked misfire, logged clue/progress, evidence board/verify, completed case, and attempt-switch reset.
- Run web unit tests and typecheck/build; refresh graph artifacts if a new helper module is added and refresh is clean.

Constraints:
- Do not modify `main`, backend code, database scripts, or legacy state files (`useStudentCaseState.ts`, `studentCase.ts`).
- Keep diffs modular to avoid unnecessary merge friction with in-progress `StudentQueryLab.tsx` work on other branches.
- Do not commit, merge, or push without explicit human authorization.

Return:
- Exact changed files, commands executed with results, and any limitations.

## Audit Prompt

Independently audit WP-329 against SSOT and this work package on an isolated worktree of `agy/wp-329-dynamic-samuel-scenes`.

Verify:
- All acceptance criteria are met with recorded test/build evidence.
- Visual state derivation is purely presentational from server-owned snapshot/feedback (no legacy client progression authority or localStorage milestone inference).
- Zero spoilers in scene/avatar `alt` text or labels; reduced-motion and responsive layout boundaries are preserved.
- Only `Allowed:` files changed, `main` is untouched, and Simplicity Check is satisfied.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path verification, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

Implemented on isolated AGY branch `agy/wp-329-dynamic-samuel-scenes` (base `d435d1d`, worktree `D:/GitHub-Repos/SequelCityWeb/.antigravitycli/worktrees/agy-wp-329`):

- Added pure, server-snapshot-driven presentation helper `apps/web/src/components/student/protectedVisualState.ts` (`deriveProtectedVisualState`) mapping server-owned `AttemptSnapshot`, active view (`briefing`, `workbench`, `case-board`), and transient query/logging/error feedback to the 5 bundled Samuel mentor avatars (`neutral`, `skeptical`, `confirmed`, `breakthrough`, `lead-unlocked`), header momentum modifiers (`building`, `caution`, `breakthrough`), and contextual bundled noir scenes (`briefing-desk`, `crime-ledger`, `records-vault`, `misfire`, `evidence-review`, `murder-board`, `breakthrough`) with case-neutral, spoiler-free `alt` text.
- Updated `ProtectedCaseHeader` in `apps/web/src/components/student/ProtectedCasePresentation.tsx` to accept `samuelVisualState` (default `"neutral"`) and `momentumModifier` (default `"building"`) instead of hardcoding them.
- Updated `apps/web/src/components/student/StudentQueryLab.tsx` to compute `visualState` via `deriveProtectedVisualState`, pass dynamic avatar/state/momentum/scene props to `ProtectedCaseHeader`, and reset transient feedback/error state (`feedbackTone`, `feedbackView`, `errorView`) on attempt switch. No edits to `styles.css` were needed because all `.samuel-avatar--*` and `.noir-scene-frame--*` rules (including reduced-motion handling) already existed.
- Added focused tests in `apps/web/src/components/student/StudentQueryLab.test.tsx` verifying visual state transitions across briefing, active workbench, blocked/failed query misfire, ready-to-log/logged clue confirmation, Evidence Board verify lead-unlocked, completed case breakthrough, and clean reset on attempt switch.
- Verification commands executed in worktree `agy-wp-329/apps/web` (using a temporary directory junction to the workspace `apps/web/node_modules`, removed immediately after verification):
  - `npx vitest run`: exit 0 — 23 test files passed, 234 tests passed (including all 20 tests in `StudentQueryLab.test.tsx`).
  - `npx tsc --noEmit`: exit 0.
  - `npm run build` (`tsc -b && vite build`): exit 0 (built in 203ms, bundling all 5 Samuel avatars and contextual noir scenes; `dist/` and `*.tsbuildinfo` cleaned after verification).
- Understand graph refresh: executed `scripts/understand/refresh-understand-graph.ps1` cleanly in this isolated worktree (767 files analyzed; updated the 4 tracked `.understand-anything/` artifacts with zero transient artifacts left behind).
- Limitations: Live browser visual walkthrough (Playwright) was not executed in this turn. Independent audit and human acceptance remain pending.

## Audit Results

## Final Decision
