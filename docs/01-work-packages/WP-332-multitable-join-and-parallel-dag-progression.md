# WP-332 Multi-Table JOIN/Aggregate Step Validation and Parallel DAG Progression

## Objective

Extend the case runtime engine and Query Lab so intermediate and advanced future cases (Cases 002+) can require multi-table `JOIN` and `GROUP BY` / `HAVING` queries (with optional faded starter SQL) and allow students to pursue parallel investigative leads modeled as a prerequisite DAG rather than a single linear track.

## Scope

### In Scope
- **Parallel DAG Task Eligibility (Backend + Frontend):**
  - Update `CaseAttemptService.snapshot()` in `apps/api/src/services/caseAttemptService.ts` so instead of returning only the first eligible step by `DisplayOrder`, the snapshot exposes `eligibleTasks` (all uncompleted steps whose `app.CaseStepPrerequisite` rows are satisfied, sorted by `DisplayOrder`) while preserving `task` (the currently focused/default eligible step) for 100% backward compatibility with linear cases (Case 001 and Case 004).
  - Allow `CaseWorkspace` (`selectedStepKey?: string | null`) to track which currently eligible parallel lead the student is focusing on (validated server-side against `eligibleTasks`; silently falls back to the first eligible task if absent, completed, or ineligible — never allowing students to jump ahead to locked steps).
  - Allow `query()` and `evidence()` to evaluate against the focused eligible task (or unambiguous eligible task) while keeping strict prerequisite enforcement and spoiler isolation (future locked steps are never sent to the browser).
  - Update `StudentQueryLab.tsx` / `ProtectedCasePresentation.tsx` so when `eligibleTasks.length > 1`, students see a compact, accessible "Active Leads" selector to switch between unlocked parallel threads; when `eligibleTasks.length <= 1` (Case 001 and Case 004), the UI renders unchanged.
- **Multi-Table (`JOIN`) & Aggregate (`GROUP BY`) Proof Validation + Faded Starters:**
  - Extend `declarativeValidatorService.ts` (introduced by WP-331) with a bounded `generic.query-result-match` validator supporting multi-table `JOIN` / aggregate (`GROUP BY` / `HAVING`) steps:
    - Declares required public evidence `tables` (all checked against the public evidence table allowlist and verified present in the learner's `FROM`/`JOIN` clauses), optional `requireJoin` / `requireGroupBy` structural flags, and a deterministic server-side canonical reference comparison (evaluating expected key/aggregate tuples against canonical public-table rows read server-side, never trusting spoofed literal projections).
  - Update `apps/api/src/services/caseContentValidationService.ts` to allow `StarterSql` to be `NULL`/empty (so intermediate/advanced cases can fade out `SELECT * FROM Table` scaffolds) and to allow `generic.query-result-match` steps to list multiple public tables without requiring a single-table starter.
- **Tests & Contracts:**
  - Add API unit/integration tests covering parallel DAG unlocking, out-of-order branch completion, convergence step unlocking only after all branch prerequisites complete, locked-step rejection, `JOIN` + `GROUP BY` positive/negative proof (including literal spoofing rejection), and empty/faded starter SQL.
  - Add focused frontend unit tests in `StudentQueryLab.test.tsx` verifying parallel lead switching and zero visual change for single-task linear snapshots.
  - Update `docs/15-case-plans/CASE-RUNTIME-CONTRACTS.md` and `docs/00-ssot/SSOT-Case-Progression.md` (only contract notes for DAG/multi-table support).
- **Simplicity Check:** Builds directly on existing `app.CaseStepPrerequisite` (which already supports a DAG in SQL Server!) and WP-331's declarative validator module. Requires zero database schema changes and zero new dependencies.

### Out of Scope
- Authoring or releasing actual Case 002–007 story content or database seed rows.
- Changing Case 001 or Case 004 linear progression or starter SQL.
- Accepting arbitrary unchecked SQL AST rules or client-side milestone flags.
- Rebuilding or modifying any installed database.

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`) modified progression, repository, and Query Lab files; WP-331 also adds `declarativeValidatorService.ts`. Source verified directly.
- Analysis performed: Required tier (cross-module API snapshot contract, progression engine, frontend Query Lab state, security/canonical proof boundaries). Inspected `apps/api/src/services/caseAttemptService.ts` (lines 17–21, 92–117, 230–340), `apps/api/src/services/caseContentValidationService.ts` (lines 47–71), `apps/api/src/types/caseRuntime.ts`, `apps/web/src/api/types.ts`, `apps/web/src/components/student/StudentQueryLab.tsx`, and `apps/web/src/components/student/ProtectedCasePresentation.tsx`.

### Affected Architecture
- Layers: Backend progression & validator services (`apps/api/src/services/`), shared API/Web TypeScript contracts (`apps/api/src/types/`, `apps/web/src/api/types.ts`), React Query Lab presentation (`apps/web/src/components/student/`), authoring/progression docs.
- Primary files/components:
  - `apps/api/src/services/caseAttemptService.ts`
  - `apps/api/src/services/declarativeValidatorService.ts` (from WP-331)
  - `apps/api/src/services/caseContentValidationService.ts`
  - `apps/api/src/types/caseRuntime.ts`
  - `apps/web/src/api/types.ts`
  - `apps/web/src/components/student/StudentQueryLab.tsx`
  - `apps/web/src/components/student/ProtectedCasePresentation.tsx`
- Upstream consumers: `apps/api/src/routes/caseRuntimeRoutes.ts`, `apps/web/src/useCaseAttempt.ts`, `apps/api/src/services/queryAttemptFeedbackService.ts`.
- Downstream dependencies: `app.CaseStepPrerequisite` (existing DAG table), `app.AttemptWorkspace` (`WorkspaceJson` bounded fields), `queryExecutionService.ts` canonical readers.

### Regression Surface
- Related tests:
  - `apps/api/src/services/caseAttemptService.test.ts`
  - `apps/api/src/services/caseContentValidationService.test.ts`
  - `apps/api/src/services/declarativeValidatorService.test.ts`
  - `apps/api/src/services/case001FullResolution.test.ts`
  - `apps/api/src/services/case004ProgressionService.test.ts`
  - `apps/web/src/components/student/StudentQueryLab.test.tsx`
  - `apps/web/src/App.test.tsx`
- User workflows: Linear Case 001 and Case 004 playthroughs (must remain identical), branching DAG case with 2+ unlocked leads, switching active lead while preserving SQL draft, convergence step unlocking after all parallel branches complete, writing `JOIN` / `GROUP BY` queries without starter SQL.
- Security/data boundaries:
  - Locked future steps (unmet prerequisites) MUST NEVER appear in `eligibleTasks`, `evidenceSteps`, or error messages.
  - A client supplying a locked or unknown `selectedStepKey` in workspace updates MUST fail closed (ignored or rejected) and never unlock or reveal that step.
  - Multi-table/aggregate validation MUST verify required public evidence tables in `FROM`/`JOIN` and cross-check returned tuples against server-side canonical data so `SELECT 'Fake' AS Name, 3 AS Cnt` cannot spoof completion.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Modifies cross-module API/frontend runtime contracts and progression architecture. Tracked `.understand-anything/` artifacts are included in `Allowed:`.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-332-multitable-join-and-parallel-dag-progression.md`
- `apps/api/src/services/caseAttemptService.ts`
- `apps/api/src/services/caseAttemptService.test.ts`
- `apps/api/src/services/declarativeValidatorService.ts`
- `apps/api/src/services/declarativeValidatorService.test.ts`
- `apps/api/src/services/caseContentValidationService.ts`
- `apps/api/src/services/caseContentValidationService.test.ts`
- `apps/api/src/services/queryExecutionService.ts`
- `apps/api/src/types/caseRuntime.ts`
- `apps/web/src/api/types.ts`
- `apps/web/src/components/student/StudentQueryLab.tsx`
- `apps/web/src/components/student/ProtectedCasePresentation.tsx`
- `apps/web/src/components/student/StudentQueryLab.test.tsx`
- `apps/web/src/styles.css` (only minimal styling for the parallel-leads selector if needed)
- `docs/15-case-plans/CASE-RUNTIME-CONTRACTS.md`
- `docs/00-ssot/SSOT-Case-Progression.md`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-332-join-and-dag-progression`)
- `database/**`
- `scripts/student-package/**`
- `apps/api/src/services/case001FullResolutionService.ts`
- `apps/api/src/services/case004ProgressionService.ts`
- `package.json`, `package-lock.json`

## Constraints

- **AGY Branch Ownership & Dependency:** `main` is owned by Codex agents. Implement on dedicated AGY branch `agy/wp-332-join-and-dag-progression` **after WP-331** (`declarativeValidatorService.ts`) is complete/merged into the AGY integration branch. Do not modify `main` or `planning/release-and-distribution`.
- Preserve 100% backward compatibility for linear snapshots: when only one task is eligible (Case 001, Case 004), `snapshot.task` behaves identically and no extra multi-lead selector chrome is shown in Query Lab.
- `validateWorkspace()` must continue rejecting unknown keys and enforcing byte limits; `selectedStepKey` is optional (`string | null | undefined`) and strictly validated.
- No database DDL changes, no installed database mutations, and no new npm dependencies.

## Required Behavior

- **Parallel DAG Progression:**
  - `snapshot()` computes `eligibleTasks`: all uncompleted steps whose prerequisites in `app.CaseStepPrerequisite` are all present in `AttemptStepEvidence`, ordered by `DisplayOrder`.
  - If `workspace.selectedStepKey` matches a step in `eligibleTasks`, `snapshot.task` focuses that step; otherwise `snapshot.task` defaults to `eligibleTasks[0] ?? null`.
  - `evidenceSteps` includes proved steps plus all currently eligible steps (never locked future steps).
  - Completing one parallel branch keeps remaining eligible branches active; a convergence step requiring both Thread A and Thread B unlocks only once both are proved.
  - When `eligibleTasks.length > 1`, `StudentQueryLab` renders an accessible "Active Leads" selector allowing the student to choose which unlocked lead to focus without losing their SQL draft.
- **Multi-Table `JOIN` / Aggregate Steps & Faded Starters:**
  - `validateCaseContent()` allows `StarterSql` to be `NULL` or empty string on steps designed for unassisted query writing.
  - `generic.query-result-match` validates multi-table (`JOIN`) and aggregate (`GROUP BY` / `HAVING`) query results by verifying:
    1. All declared public evidence tables appear in the learner's sanitized `FROM`/`JOIN` clauses.
    2. Optional structural requirements (`requireJoin`, `requireGroupBy`) are satisfied by tokenized SQL inspection (not naive substring match inside comments/string literals).
    3. Returned rows match canonical server-computed/verified expected tuples (preventing hardcoded literal spoofing).

## Acceptance Criteria

- [ ] A synthetic DAG case with entry step -> parallel Branch A and Branch B -> convergence step allows completing Branch A and Branch B in either order and unlocks the convergence step only after both are proved.
- [ ] Locked future steps never appear in `eligibleTasks` or `evidenceSteps`, and setting `workspace.selectedStepKey` to a locked or invalid step key never reveals or advances that step.
- [ ] A synthetic multi-table `JOIN` + `GROUP BY` step with `StarterSql = NULL` passes `validateCaseContent()`, accepts valid joined/aggregated queries, and rejects single-table queries or hardcoded literal projections.
- [ ] In `StudentQueryLab`, the parallel-leads selector renders and switches focus cleanly when `eligibleTasks.length > 1`, and does not render when `eligibleTasks.length <= 1` (Case 001 / Case 004 unchanged).
- [ ] All existing API and web unit tests, plus TypeScript typecheck/build, pass with zero regression.
- [ ] No files outside `Allowed:` were modified, and `main` was untouched.

## Code Prompt

Implement WP-332 on dedicated AGY branch `agy/wp-332-join-and-dag-progression` (stacked on WP-331).

Scope:
- Modify only the files listed under `Allowed:`.
- Add `eligibleTasks` and server-validated `workspace.selectedStepKey` focus selection to `CaseAttemptService` and shared API/Web types.
- Add `generic.query-result-match` (`JOIN` / `GROUP BY` / canonical tuple verification) to `declarativeValidatorService.ts` and permit `NULL`/faded `StarterSql` in `caseContentValidationService.ts`.
- Add the conditional accessible "Active Leads" selector to `StudentQueryLab.tsx` (rendered only when `eligibleTasks.length > 1`).
- Add comprehensive API and web unit tests for DAG branching, convergence, locked-step fail-closed behavior, `JOIN`/`GROUP BY` verification, literal spoofing rejection, and faded starters.
- Update contract docs, run API/web tests and builds, and refresh Understand graph artifacts before audit.

Constraints:
- Preserve exact existing UI and API behavior for Case 001 and Case 004.
- Never expose locked steps or validator parameters to the browser.
- Do not touch `main` or databases; do not commit, merge, or push without authorization.

Return:
- Exact changed files, commands executed with results, and any limitations.

## Audit Prompt

Independently audit WP-332 against SSOT and this work package on an isolated worktree of `agy/wp-332-join-and-dag-progression`.

Verify:
- Parallel DAG eligibility, convergence gating, and fail-closed rejection of locked `selectedStepKey` values.
- `JOIN`/`GROUP BY` canonical verification and resistance to comment/string-literal tricks and literal-projection spoofing.
- Zero spoiler exposure and zero UI/progression regression on linear Case 001 and Case 004 flows.
- Accessibility of the conditional "Active Leads" selector, Simplicity Check, `Allowed:` scope, untouched `main`, and refreshed graph integrity.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path checks, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

## Audit Results

## Final Decision
