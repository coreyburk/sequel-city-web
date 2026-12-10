# WP-334 Retire Dead Legacy Client-Side Case State and Consolidate Admin Diagnostics

## Objective

Remove ~6,000+ lines of obsolete, parallel client-side case state, legacy progression definitions, and unused student views (`useStudentCaseState.ts`, `studentCase.ts`, `studentCase001.ts`, `studentCaseModule.ts`, and unused legacy student components) so the protected backend-owned runtime (`useCaseAttempt.ts` + `StudentQueryLab.tsx`) is the single frontend source of truth, while keeping Developer/Admin mode diagnostics and legacy localStorage note-import compatibility intact.

## Scope

### In Scope
- **Extract Minimal Shared UI Types:**
  - Move the handful of UI types still imported by active components (`QueryResultsTable.tsx`, `QueryRunner.tsx`, `studentCaseLibrary.ts`) — specifically `StudentClueLogOutcome`, `StudentClueLogStatus`, `StudentEvidenceFeedbackTone`, `StoryBrief`, and any active `StudentView` / `CaseDossier` type aliases — into a small, clean module `apps/web/src/components/student/studentUiTypes.ts`.
  - Update imports in `QueryResultsTable.tsx`, `QueryRunner.tsx`, `studentCaseLibrary.ts`, and `App.tsx`.
- **Decouple Developer/Admin Mode Diagnostics from `useStudentCaseState.ts`:**
  - Inspect `AdminInvestigationDiagnostics` in `apps/web/src/App.tsx` (lines 477–483, currently the only production caller of `useStudentCaseState`) and `DeveloperInvestigationThreadsPanel.tsx`.
  - Replace the 4,790-line `useStudentCaseState` dependency in Admin/Developer mode with a lightweight, read-only diagnostic panel (either reading current `durableCase` snapshot/evidence steps when available or inspecting read-only localStorage/API health summary without maintaining a parallel client-side Case 001 / Case 004 state machine).
- **Retire Obsolete Legacy Frontend Modules & Their Legacy Tests:**
  - Remove dead/unreferenced legacy progression and duplicate case-content files:
    - `apps/web/src/useStudentCaseState.ts`, `useStudentCaseState.case001.test.tsx`, `useStudentCaseState.upsert.test.tsx`
    - `apps/web/src/studentCase.ts`
    - `apps/web/src/studentCase001.ts`, `studentCase001Progress.ts`, `studentCase001Progress.test.ts`
    - `apps/web/src/studentCaseModule.ts`, `studentCaseModule.test.ts`
    - `apps/web/src/caseAuthoring.ts`, `caseAuthoring.test.ts` (verify no active runtime or test outside legacy suite imports it; retain only if still needed by active contract tests)
    - Unused legacy student components verified to have zero production callers: `StudentBriefingView.tsx`, `StudentEvidenceBoardView.tsx`, `StudentMentorHeader.tsx`, `StudentPlayableCaseSkeletonView.tsx`, `StudentPlayableCaseSkeletonView.test.tsx`, `StudentCaseLandingPage.tsx`, `CurrentCaseTask.tsx`, `CurrentCaseTask.test.tsx`, and unused `apps/web/src/features/queryReinforcement/**` / `apps/web/src/features/samuelReactions/**` (only after verifying zero active imports).
    - **Coordination with WP-326:** Verify status of `StudentSuspectTheoryPanel.tsx` before deleting; if WP-326 (in progress on Codex's `planning/release-and-distribution`) has been integrated or retired it, act accordingly — do **not** delete CSS rules in `styles.css` still used by `StudentQueryLab.tsx` or WP-326's celebration dialogs!
- **Preserve Legacy Save Import:**
  - Keep `importLegacy()` inside `StudentQueryLab.tsx` working unchanged so any student with an older browser `localStorage` save can still import unverified notes and SQL drafts.
- **Simplicity Check:** Net deletion of ~6,000+ lines of duplicate dead code replaced by one small shared types file and a clean Admin diagnostic component. Reduces bundle/maintenance surface and eliminates dual-representation confusion for instructors and future agents.

### Out of Scope
- Changing backend API endpoints, progression rules, database schema, or SQL seed scripts.
- Modifying `StudentQueryLab.tsx` gameplay behavior or removing `importLegacy()`.
- Changing `studentCaseLibrary.ts` case cards or artwork metadata.
- Deleting CSS rules that are still referenced by `StudentQueryLab.tsx`, `ProtectedCasePresentation.tsx`, `App.tsx`, or Developer mode.

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`) modified `App.tsx`, `StudentQueryLab.tsx`, and `ProtectedCasePresentation.tsx`. All legacy references were verified directly via repository-wide import search on current source.
- Analysis performed: Required tier (large cross-module frontend structural cleanup and test suite retirement). Verified via source search that:
  - `App.tsx` imports `useStudentCaseState` ONLY inside `AdminInvestigationDiagnostics()` (lines 477–483).
  - `QueryResultsTable.tsx` and `QueryRunner.tsx` import only TypeScript type aliases from `studentCase.ts`.
  - `StudentBriefingView.tsx`, `StudentEvidenceBoardView.tsx`, `StudentMentorHeader.tsx`, `StudentPlayableCaseSkeletonView.tsx`, `StudentCaseLandingPage.tsx`, and `CurrentCaseTask.tsx` have zero production callers in `App.tsx` or `StudentQueryLab.tsx`.

### Affected Architecture
- Layers: React frontend (`apps/web/src/`), component unit tests, Playwright browser specs (verify none rely on deleted legacy exports).
- Primary files/components:
  - `apps/web/src/components/student/studentUiTypes.ts` (new minimal shared types module)
  - `apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`
  - `apps/web/src/components/QueryResultsTable.tsx`, `apps/web/src/components/QueryRunner.tsx`
  - `apps/web/src/components/student/studentCaseLibrary.ts`
  - `apps/web/src/components/developer/DeveloperInvestigationThreadsPanel.tsx`
  - Legacy files slated for removal (listed in `Allowed:`).
- Upstream consumers: `apps/web/src/main.tsx`, Vite build (`npm run build`), Vitest test suite, Playwright browser tests, `scripts/student-package/build-student-tester-package.ps1` (packages `apps/web/src` — file count in student ZIP will shrink cleanly).
- Downstream dependencies: `apps/web/src/features/investigationThreads/**`, `apps/web/src/styles.css`, `apps/web/tests/browser/*.spec.ts`.

### Regression Surface
- Related tests:
  - `apps/web/src/App.test.tsx`
  - `apps/web/src/components/student/StudentQueryLab.test.tsx`
  - `apps/web/src/useCaseAttempt.test.tsx`
  - All remaining Vitest tests (`npm test` in `apps/web`)
  - `npm run build` / `tsc --noEmit` in `apps/web`
  - Playwright browser tests (`student-mode.spec.ts`, `case-001-full-resolution.spec.ts`, `case-001-live-smoke.spec.ts`, `reading-size.spec.ts`)
  - `scripts/tests/test-student-package-script-shims.ps1` (packaging check)
- User workflows: Student Case Library -> Case 001 & Case 004 protected Query Lab, Evidence Board, Suspect Theory verification, legacy localStorage note import (`importLegacy`), Developer/Admin mode tools (Health, Schema Explorer, Query Runner, Query History, Suspect Verification, Admin diagnostics).
- Security/data boundaries: Deleting legacy client-side progression eliminates any residual risk of stale client-side milestone logic or hardcoded case prose resurfacing; `importLegacy()` continues treating browser `localStorage` data strictly as untrusted notes/drafts, never as proof.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Deleting dozens of legacy TypeScript modules and adding `studentUiTypes.ts` materially alters frontend module count and dependency edges. Tracked `.understand-anything/` artifacts are included in `Allowed:`.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-334-retire-legacy-frontend-case-state.md`
- `apps/web/src/components/student/studentUiTypes.ts`
- `apps/web/src/App.tsx`
- `apps/web/src/App.test.tsx`
- `apps/web/src/components/QueryResultsTable.tsx`
- `apps/web/src/components/QueryRunner.tsx`
- `apps/web/src/components/student/studentCaseLibrary.ts`
- `apps/web/src/components/developer/DeveloperInvestigationThreadsPanel.tsx`
- `apps/web/src/useStudentCaseState.ts`
- `apps/web/src/useStudentCaseState.case001.test.tsx`
- `apps/web/src/useStudentCaseState.upsert.test.tsx`
- `apps/web/src/studentCase.ts`
- `apps/web/src/studentCase001.ts`
- `apps/web/src/studentCase001Progress.ts`
- `apps/web/src/studentCase001Progress.test.ts`
- `apps/web/src/studentCaseModule.ts`
- `apps/web/src/studentCaseModule.test.ts`
- `apps/web/src/caseAuthoring.ts`
- `apps/web/src/caseAuthoring.test.ts`
- `apps/web/src/components/student/StudentBriefingView.tsx`
- `apps/web/src/components/student/StudentEvidenceBoardView.tsx`
- `apps/web/src/components/student/StudentMentorHeader.tsx`
- `apps/web/src/components/student/StudentPlayableCaseSkeletonView.tsx`
- `apps/web/src/components/student/StudentPlayableCaseSkeletonView.test.tsx`
- `apps/web/src/components/student/StudentCaseLandingPage.tsx`
- `apps/web/src/components/student/CurrentCaseTask.tsx`
- `apps/web/src/components/student/CurrentCaseTask.test.tsx`
- `apps/web/src/components/student/StudentSuspectTheoryPanel.tsx`
- `apps/web/src/components/student/StudentSuspectTheoryPanel.test.tsx`
- `apps/web/src/features/investigationThreads/**`
- `apps/web/src/features/queryReinforcement/**`
- `apps/web/src/features/samuelReactions/**`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-334-retire-legacy-frontend`)
- `apps/api/**`
- `database/**`
- `scripts/**`
- `apps/web/src/components/student/StudentQueryLab.tsx`
- `apps/web/src/components/student/ProtectedCasePresentation.tsx`
- `apps/web/src/useCaseAttempt.ts`
- `apps/web/src/styles.css`
- `apps/web/src/assets/**`
- `package.json`, `package-lock.json`, `apps/web/package.json`

## Constraints

- **AGY Branch Ownership & Sequencing:** `main` is owned by Codex agents. Implement on dedicated AGY branch `agy/wp-334-retire-legacy-frontend` **after WP-329** (and after coordinating with Codex's WP-326 status regarding `StudentSuspectTheoryPanel.tsx`). Do not touch `main` or `planning/release-and-distribution`.
- Before deleting any file, verify via repository-wide import search (including `apps/web/tests/**`) that zero active source or test files depend on it.
- Do not delete any image assets in `apps/web/src/assets/**` (they are used by `studentCaseLibrary.ts` and WP-329's dynamic scenes/avatars) or CSS rules in `apps/web/src/styles.css`.
- Keep Developer/Admin mode rendering cleanly with zero runtime console errors and zero broken tests.
- No new dependencies, no backend/database changes.

## Required Behavior

- `apps/web/src/components/student/studentUiTypes.ts` exports the minimal shared UI types (`StudentClueLogOutcome`, `StudentClueLogStatus`, `StudentEvidenceFeedbackTone`, `StoryBrief`, etc.) used by `QueryResultsTable.tsx`, `QueryRunner.tsx`, and `studentCaseLibrary.ts`.
- `App.tsx` no longer imports `useStudentCaseState.ts`; Developer/Admin mode renders clean diagnostic information without mounting a parallel client-side Case 001 / Case 004 state machine.
- All verified dead legacy files (`useStudentCaseState.ts`, `studentCase.ts`, `studentCase001.ts`, `studentCase001Progress.ts`, `studentCaseModule.ts`, unused legacy student views, and unreferenced legacy `features/*` modules) are deleted cleanly with zero dangling imports or broken tests.
- `StudentQueryLab.tsx`'s `importLegacy()` remains functional and tested.

## Acceptance Criteria

- [ ] `useStudentCaseState.ts`, `studentCase.ts`, `studentCase001.ts`, `studentCaseModule.ts`, and all verified unreferenced legacy student views are removed with zero broken imports across `apps/web/src` and `apps/web/tests`.
- [ ] `QueryResultsTable.tsx`, `QueryRunner.tsx`, and `studentCaseLibrary.ts` compile cleanly against `studentUiTypes.ts`.
- [ ] Developer/Admin mode in `App.tsx` renders and passes `App.test.tsx` without depending on `useStudentCaseState.ts`.
- [ ] All remaining `apps/web` Vitest unit tests, TypeScript typecheck (`tsc --noEmit`), and Vite production build (`npm run build`) pass cleanly.
- [ ] Relevant Playwright browser tests (e.g., `student-mode.spec.ts` / `reading-size.spec.ts`) confirm Student mode and Developer mode work without regression.
- [ ] Understand graph artifacts are refreshed cleanly to reflect the removed legacy modules.
- [ ] No files outside `Allowed:` were modified, and `main` was untouched.

## Code Prompt

Implement WP-334 on dedicated AGY branch `agy/wp-334-retire-legacy-frontend` (branched from reviewed `main`, after WP-329 and WP-326 coordination).

Scope:
- Modify/delete only the files listed under `Allowed:`.
- Extract minimal shared UI types into `apps/web/src/components/student/studentUiTypes.ts` and update imports in `QueryResultsTable.tsx`, `QueryRunner.tsx`, and `studentCaseLibrary.ts`.
- Replace `AdminInvestigationDiagnostics`'s dependency on `useStudentCaseState.ts` in `App.tsx` / `DeveloperInvestigationThreadsPanel.tsx` with a lightweight, read-only diagnostic view.
- Verify zero active callers across `apps/web/src` and `apps/web/tests` before deleting each legacy module and its legacy-only unit test; preserve `StudentQueryLab.tsx`, `ProtectedCasePresentation.tsx`, `assets/**`, and `styles.css`.
- Run `apps/web` tests, TypeScript typecheck, Vite build, and non-SQL browser smoke checks; refresh Understand graph artifacts before audit.

Constraints:
- Do not modify `main`, backend code, database scripts, or `styles.css`.
- Do not break `importLegacy()` in `StudentQueryLab.tsx`.
- Do not commit, merge, or push without explicit human authorization.

Return:
- Exact removed/changed files, net line reduction, commands executed with results, and any limitations.

## Audit Prompt

Independently audit WP-334 against SSOT and this work package on an isolated worktree of `agy/wp-334-retire-legacy-frontend`.

Verify:
- Zero broken imports, missing types, or runtime regressions in Student mode (Case 001 / Case 004 / `importLegacy`) and Developer/Admin mode.
- No active assets, active CSS, or active backend/database paths were accidentally touched.
- Clean TypeScript typecheck, production Vite build, Vitest suite, and refreshed Understand graph with no transient temp/trash/log artifacts.
- Simplicity Check, `Allowed:` file scope, and untouched `main`.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path checks, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

## Audit Results

## Final Decision
