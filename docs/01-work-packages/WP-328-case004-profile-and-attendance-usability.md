# WP-328 Case 004 Mastermind Profile and Attendance Usability

## Objective

Reduce mechanical clue-logging fatigue on Case 004 Step 10 (`mastermind-profile`) and remove overly strict row-exclusion rejections on Case 004 Step 14 (`attendance-comparison`) while preserving evidence-grounded proof, spoiler safety, and anti-guessing boundaries.

## Scope

### In Scope
- Refine `case004.mastermind-profile` in `apps/api/src/services/case004ProgressionService.ts` so completion requires logging the actionable investigative profile categories used by downstream steps (`paid-hit`, `female`, `money`, `december`, `symphony`, `red-hair`, `bmw`, `height` — 8 actionable categories) rather than forcing students to click through flavor-only clues (`stilettos`, `jewelry`) to advance. Flavor transcripts remain loggable as optional notebook/profile details without blocking progression.
- Refine `case004.attendance-comparison` in `apps/api/src/services/case004ProgressionService.ts` so a candidate-scoped `EventRegistration` query (filtered to the two proved candidate `EventPersonID`s, with no unrelated people returned) that includes all 3 proved December Symphony `EventID`s for both candidates satisfies the step even when other events attended by those two candidates also appear in the result set.
- Preserve compatibility with existing in-progress attempts (including attempts that already logged flavor categories or use `WP-327` earned profile tokens) and with `case004ProgressionService.test.ts` / `caseAttemptService.test.ts` / browser walkthroughs.
- Update `case004.mastermind-profile` collection progress denominator exposed through `CASE004_HANDLERS["mastermind-profile"].required` (and any corresponding unit/browser expectations) so the UI counter (`Collected evidence: X / Y`) accurately reflects the required actionable proof count.
- **Simplicity Check:** Both fixes adjust existing deterministic predicate logic in `case004ProgressionService.ts` without introducing new services, schema changes, database rebuilds, or new dependencies.

### Out of Scope
- Editing canonical SQL seed scripts (`database/01..03*.sql`), installed databases, or Case 001 progression (Case 001 Step 3 UX was separately addressed in Codex's in-progress WP-325 on `planning/release-and-distribution`).
- Allowing unfiltered full-table `SELECT * FROM EventRegistration` dumps to satisfy `attendance-comparison`.
- Changing Case 004 `DriversLicense` token presentation (owned by WP-327) or suspect verification rules.
- Creating new abstractions or declarative validator engines (owned by WP-331).

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`, WP-316 through WP-321) modified API progression, repository, frontend components, database scripts, and installer scripts. All paths and dependencies below were verified directly against current source.
- Analysis performed: Required tier (Case 004 progression/state-machine change). Inspected `apps/api/src/services/case004ProgressionService.ts`, `apps/api/src/services/caseAttemptService.ts`, `apps/api/src/services/caseContentValidationService.ts`, `apps/api/src/services/case004ProgressionService.test.ts`, and `apps/web/src/components/student/StudentQueryLab.tsx`.

### Affected Architecture
- Layers: API progression evaluator (`apps/api/src/services/`), API unit tests, and live Case 004 browser test expectations.
- Primary files/components:
  - `apps/api/src/services/case004ProgressionService.ts` (`CASE004_HANDLERS`, `profileCategories`, `collectCase004` cases `"mastermind-profile"` and `"attendance-comparison"`).
  - `apps/api/src/services/case004ProgressionService.test.ts`
  - `apps/api/src/services/caseAttemptService.test.ts`
- Upstream consumers: `apps/api/src/services/caseAttemptService.ts` (reads `CASE004_HANDLERS[step].required` for `task.collection`, calls `collectCase004`, and validates emitted `Profile:*` facts against `app.CaseFactDefinition`), `apps/api/src/services/caseContentValidationService.ts` (reads `CASE004_HANDLERS` keys/modes/tables).
- Downstream dependencies: `apps/web/src/components/student/StudentQueryLab.tsx` (renders `Collected evidence: accepted / required` and WP-327's earned profile tokens for `female`, `red-hair`, `bmw`, `height`), `apps/api/src/services/queryAttemptFeedbackService.ts`.

### Regression Surface
- Related tests:
  - `apps/api/src/services/case004ProgressionService.test.ts`
  - `apps/api/src/services/caseAttemptService.test.ts`
  - `apps/api/src/services/caseContentValidationService.test.ts`
  - `apps/web/tests/browser/case-001-live-smoke.spec.ts` (Case 004 walkthrough, if affected by collection count)
  - `scripts/tests/test-case-runtime-bootstrap.ps1` (only through the exclusive `SequelCityRuntimeTest_Workspace` runner if SQL integration is exercised)
- User workflows: Case 004 post-confession mastermind profiling, earned profile token generation (`female`, `red-hair`, `bmw`, `height`), December Symphony attendance comparison (both exact `EventPersonID + EventID` filter and candidate-only `EventPersonID IN (...)` filter), resume of saved attempts with previously logged flavor clues.
- Security/data boundaries: Canonical row verification (`canonical004`) remains mandatory before `collectCase004` runs; literal/spoofed rows, wrong `PersonID`/`ReportID` transcripts, and broad unfiltered `EventRegistration` scans must remain rejected. No hidden answers or unearned facts may be leaked.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Case 004 progression behavior is a Required-tier surface and the graph baseline (`c49b1f3`) is already structurally stale. Include the four tracked graph artifacts in scope so the implementation branch refreshes them cleanly before audit (or explicitly record any branch/worktree limitation if deferred).

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-328-case004-profile-and-attendance-usability.md`
- `apps/api/src/services/case004ProgressionService.ts`
- `apps/api/src/services/case004ProgressionService.test.ts`
- `apps/api/src/services/caseAttemptService.test.ts`
- `apps/web/tests/browser/case-001-live-smoke.spec.ts`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-328-case004-profile-attendance`)
- `database/**`
- `apps/api/src/services/caseAttemptService.ts`
- `apps/api/src/services/case001FullResolutionService.ts`
- `apps/api/src/services/caseVerificationService.ts`
- `apps/api/src/services/studentRestrictedTables.ts`
- `apps/web/src/components/student/StudentQueryLab.tsx`
- `scripts/student-package/**`
- Installed SQL databases, credentials, saved attempts, or unrelated work packages

## Constraints

- **AGY Branch Ownership:** `main` is owned by Codex agents. Implement, test, and audit this work package in AGY on a dedicated feature branch (recommended: `agy/wp-328-case004-profile-attendance`) branched from reviewed `main`. Do not commit or push directly to `main`, and do not disturb Codex's active `planning/release-and-distribution` working tree.
- Preserve deterministic, server-authoritative progression and `canonical004` proof verification.
- Keep `Profile:female`, `Profile:red-hair`, `Profile:bmw`, `Profile:height`, `Profile:december`, `Profile:symphony`, `Profile:money`, and `Profile:paid-hit` fact keys unchanged so downstream `DriversLicense` tokens (WP-327) and `app.CaseFactDefinition` validation remain 100% compatible.
- Do not break saved in-progress attempts that already collected `stilettos` or `jewelry` in `app.AttemptEvidenceItem`: only actionable categories count toward the required completion threshold, while optional flavor categories remain accepted without throwing errors.
- Do not allow an unfiltered `EventRegistration` query (containing unrelated `EventPersonID`s) to pass `attendance-comparison`.
- No new dependencies, no database schema changes, and no destructive SQL operations.

## Required Behavior

- **Mastermind Profile (`case004.mastermind-profile`):**
  - Define the 8 actionable profile categories required for completion: `paid-hit`, `female`, `money`, `december`, `symphony`, `red-hair`, `bmw`, `height`.
  - Keep optional flavor categories (`stilettos`, `jewelry`) recognized when a student logs those rows so the student receives normal logging feedback and notebook capture rather than a false rejection, but do not require them to complete the step or count them toward the 8-item required completion check.
  - Set `CASE004_HANDLERS["mastermind-profile"].required` to `8` and ensure `collectCase004` marks `completed: true` if and only if all 8 actionable categories have been collected (ignoring any optional flavor keys in `previous?.items` when evaluating completion).
- **Attendance Comparison (`case004.attendance-comparison`):**
  - Require at least 2 proved candidate `EventPersonID`s (`EventPersonID:candidate:*`) and 3 proved December Symphony `EventID`s (`EventID:*`).
  - Require every returned row to belong to one of the proved candidate `EventPersonID`s (`rows.every(row => people.includes(evidenceField(row, "EventPersonID")))`) so broad/unfiltered queries still fail closed.
  - Require the returned result set to contain every `(candidate, EventID)` pair for both candidates across all 3 proved December Symphony events, while **allowing** additional rows for other events attended by those same two candidates (so `SELECT * FROM EventRegistration WHERE EventPersonID IN (<cand1>, <cand2>)` succeeds alongside the stricter `AND EventID IN (...)` form).

## Acceptance Criteria

- [ ] Logging Jeremy Bowers's actionable profile transcripts covering all 8 required categories (`paid-hit`, `female`, `money`, `december`, `symphony`, `red-hair`, `bmw`, `height`) completes `mastermind-profile` without requiring `stilettos` or `jewelry`.
- [ ] Logging only `stilettos` / `jewelry` alongside 6 or 7 actionable categories does **not** prematurely complete `mastermind-profile` (flavor clues cannot substitute for missing actionable categories).
- [ ] Logging a flavor-only transcript (`stilettos` or `jewelry`) still succeeds cleanly as an optional clue without returning a 422 rejection, and existing saved attempts that previously logged them resume without error.
- [ ] On `attendance-comparison`, a query filtered to the two proved candidate `EventPersonID`s that returns all 6 required `(candidate, December Symphony EventID)` rows plus other events for those same two candidates passes.
- [ ] On `attendance-comparison`, a query that includes rows for any unrelated `EventPersonID`, omits any of the 6 required `(candidate, EventID)` pairs, or returns non-canonical rows is rejected.
- [ ] Unit tests in `case004ProgressionService.test.ts` and `caseAttemptService.test.ts` cover all positive and negative paths above and pass cleanly; TypeScript typecheck passes.
- [ ] No files outside `Allowed:` were modified, and `main` was untouched.

## Code Prompt

Implement WP-328 on dedicated AGY branch `agy/wp-328-case004-profile-attendance` (branched from reviewed `main`).

Scope:
- Modify only the files listed under `Allowed:`.
- Update `case004.mastermind-profile` in `apps/api/src/services/case004ProgressionService.ts` so the 8 actionable categories govern completion while optional flavor categories remain accepted without substituting for actionable clues.
- Update `case004.attendance-comparison` in `apps/api/src/services/case004ProgressionService.ts` so candidate-scoped queries (`EventPersonID IN (...)`) containing all 6 required `(candidate, EventID)` pairs pass even when those two candidates' other events appear, while unrelated `EventPersonID` rows remain rejected.
- Add focused unit tests in `case004ProgressionService.test.ts` (and `caseAttemptService.test.ts` if collection progress/resumption behavior is tested) covering both positive and negative paths.
- Run API tests and typecheck; refresh Understand graph artifacts if cleanly attributable to this branch, or record any limitation.

Constraints:
- Do not modify `main`, database scripts, installed databases, or unrelated files.
- Preserve all emitted `Profile:*` fact keys and `canonical004` proof checks.
- Do not commit, merge, or push without explicit human authorization.

Return:
- Exact changed files, commands executed with results, and any limitations.

## Audit Prompt

Independently audit WP-328 against SSOT and this work package on an isolated worktree of `agy/wp-328-case004-profile-attendance`.

Verify:
- All acceptance criteria are satisfied with recorded evidence.
- `mastermind-profile` requires all 8 actionable categories (`paid-hit`, `female`, `money`, `december`, `symphony`, `red-hair`, `bmw`, `height`), does not let `stilettos`/`jewelry` substitute for missing actionable categories, and does not break saved attempts or WP-327 token compatibility.
- `attendance-comparison` accepts candidate-scoped queries with extra events for those two candidates, while rejecting unfiltered queries containing unrelated `EventPersonID`s or missing any of the 6 required pairs.
- `canonical004` proof verification and spoiler boundaries are intact.
- Only `Allowed:` files changed, `main` is untouched, Simplicity Check is satisfied, and graph update status is accurately recorded.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path verification, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

Implemented on isolated AGY branch `agy/wp-328-case004-profile-attendance` (base `d435d1d`, worktree `D:/GitHub-Repos/SequelCityWeb/.antigravitycli/worktrees/agy-wp-328`):

- Updated `apps/api/src/services/case004ProgressionService.ts`:
  - Exported `REQUIRED_PROFILE_CATEGORIES` (8 actionable categories: `paid-hit`, `female`, `money`, `december`, `symphony`, `red-hair`, `bmw`, `height`) and updated `CASE004_HANDLERS["mastermind-profile"].required` from `10` to `8`.
  - Updated `collectCase004` completion evaluation for `mastermind-profile` to require all 8 `REQUIRED_PROFILE_CATEGORIES` while still accepting optional flavor transcripts (`stilettos`, `jewelry`) without 422 rejection and without allowing flavor categories to substitute for missing actionable clues.
  - Updated `case004.attendance-comparison` to accept candidate-scoped `EventRegistration` queries (`EventPersonID` restricted to the two proved candidates) that include all 6 required `(candidate, December Symphony EventID)` rows alongside other events attended by those same two candidates, while still rejecting any row with an unrelated `EventPersonID` or any missing required pair.
- Updated `apps/api/src/services/case004ProgressionService.test.ts` with focused unit tests covering actionable-only completion, flavor-only logging without 422, non-substitution when flavor clues push total items to 9 while `bmw` is missing, resume completion once `bmw` is added, candidate-scoped attendance with extra events, and rejection of unfiltered rows containing an unrelated `EventPersonID`.
- Verification commands executed in worktree `agy-wp-328/apps/api`:
  - `npm test` (all 26 API test files, including `case004ProgressionService.test.ts`, `caseAttemptService.test.ts`, `caseContentValidationService.test.ts`, and `case001FullResolution.test.ts`): exit 0, all PASS.
  - `npx tsc --noEmit`: exit 0.
- Understand graph refresh: executed `scripts/understand/refresh-understand-graph.ps1` cleanly in this isolated worktree (766 files analyzed; updated the 4 tracked `.understand-anything/` artifacts with zero transient artifacts left behind).
- Limitations: Live SQL Server integration (`CASE_RUNTIME_INTEGRATION=1` via `SequelCityRuntimeTest_Workspace`) and Playwright browser walkthroughs were not executed in this turn. Independent audit and human acceptance remain pending.

## Audit Results

## Final Decision
