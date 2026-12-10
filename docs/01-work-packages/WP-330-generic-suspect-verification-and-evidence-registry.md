# WP-330 Generic Suspect Verification Procedure and Centralized Evidence Table Registry

## Objective

Replace case-specific suspect verification stored procedures (`dbo.VerifySuspectSubmission` hardcoded to Case 004 and `app.CheckCase001Suspect` dedicated to Case 001) with one generic, bounded `app.VerifyCaseSuspect` procedure backed by `dbo.CaseAnswerKey`, and consolidate duplicated public evidence table allowlists across the API and installer into a single canonical manifest.

## Scope

### In Scope
- **Generic Suspect Verification (`app.VerifyCaseSuspect`):**
  - Add a bounded, `EXECUTE AS OWNER` (or existing `solution_verifier` privilege model matching `SSOT-SQL-Safety-Rules.md`) stored procedure `app.VerifyCaseSuspect(@CaseId nvarchar(50), @AnswerRole nvarchar(50), @Suspect nvarchar(100))` in `database/01-SequelCityCrimesDB - Create DB.sql` and grant `EXECUTE` to `sequel_repository` (and explicitly keep `DENY` on `sequel_learner`) in `database/03-SequelCityCrimesDB - ForeignKeys.sql`.
  - Seed Case 001's `culprit` answer record into `dbo.CaseAnswerKey` in `database/02-SequelCityCrimesDB - Insert Data.sql` alongside Case 004's `trigger_man` and `mastermind` records so every case uses the same answer-key table.
  - Retain backward-compatible `dbo.VerifySuspectSubmission` and `app.CheckCase001Suspect` wrappers (or preserve existing compatibility contracts) so legacy Admin/Developer verification endpoints and older tests do not break during transition.
  - Add `verifyCaseSuspect(caseId, answerRole, suspect)` to `apps/api/src/repositories/caseRuntimeRepository.ts` and route `CaseAttemptService.verify()` through it, removing case-ID-specific verification dispatch branches while keeping attempt-earned `ProvenFact` anti-guessing enforcement intact.
- **Centralized Evidence Table Registry:**
  - Create one canonical manifest (e.g., `database/evidence-tables.json`) listing the public student evidence tables (`CrimeType`, `CrimeSceneReport`, `DriversLicense`, `PersonsOfInterest`, `EventSchedule`, `EventRegistration`, `FitNFlabClub`, `FitNFlabClubCheckIn`, `Employment`, `InterviewLog`) and their primary/proof key columns.
  - Load this single manifest from `apps/api/src/services/studentRestrictedTables.ts`, `apps/api/src/services/databaseIdentityService.ts`, and `scripts/student-package/install-student-database.ps1` (and ensure `scripts/student-package/build-student-tester-package.ps1` packages `database/evidence-tables.json`).
- **Tests & Documentation:**
  - Update unit/contract tests (`caseVerificationService.test.ts`, `caseAttemptService.test.ts`, `studentRestrictedTables.test.ts`, `databaseIdentityService.test.ts`, `caseRuntimeRepository.test.ts`, `test-student-launcher.ps1`, `test-case-runtime-bootstrap.ps1` fixtures if affected) and `database/README.md` / `docs/07-api-contracts/case-verification-endpoints.md` / `docs/08-database/schema-access-rules.md`.
- **Simplicity Check:** Eliminates duplicated table allowlists in three files and prevents adding a new SQL stored procedure for every future case (Cases 002, 003, 005, 006, 007) using a single small JSON manifest and one parameterized SQL procedure.

### Out of Scope
- Adding new evidence tables or authoring Case 002+ story data.
- Rebuilding or mutating the installed classroom database `SequelCityCrimesDB` (requires separate explicit exact-target human authorization).
- Changing `sequel_learner` read-only permissions or exposing `dbo.CaseAnswerKey` / `app.*` to student SQL queries.
- Building the declarative step validator engine (owned by WP-331) or splitting the 40k-line seed file (owned by WP-333).

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`, WP-316 through WP-321) altered API services, database scripts, and installer scripts. Source files were verified directly.
- Analysis performed: Required tier (database schema/procedures, restricted-table security boundaries, cross-module API + PowerShell installer). Inspected `database/01-SequelCityCrimesDB - Create DB.sql`, `database/03-SequelCityCrimesDB - ForeignKeys.sql`, `apps/api/src/services/caseVerificationService.ts`, `apps/api/src/repositories/caseRuntimeRepository.ts`, `apps/api/src/services/caseAttemptService.ts`, `apps/api/src/services/studentRestrictedTables.ts`, `apps/api/src/services/databaseIdentityService.ts`, and `scripts/student-package/install-student-database.ps1`.

### Affected Architecture
- Layers: Database DDL/seed/grants (`database/`), PowerShell installer/packager (`scripts/student-package/`), API repository & security services (`apps/api/src/`), API contracts & DB docs (`docs/`).
- Primary files/components:
  - `database/evidence-tables.json` (new canonical manifest)
  - `database/01-SequelCityCrimesDB - Create DB.sql`, `database/02-SequelCityCrimesDB - Insert Data.sql`, `database/03-SequelCityCrimesDB - ForeignKeys.sql`
  - `apps/api/src/repositories/caseRuntimeRepository.ts`
  - `apps/api/src/services/caseAttemptService.ts`
  - `apps/api/src/services/caseVerificationService.ts`
  - `apps/api/src/services/studentRestrictedTables.ts`
  - `apps/api/src/services/databaseIdentityService.ts`
  - `scripts/student-package/install-student-database.ps1`
  - `scripts/student-package/build-student-tester-package.ps1`
- Upstream consumers: `apps/api/src/routes/caseRoutes.ts`, `apps/api/src/routes/caseRuntimeRoutes.ts`, `apps/api/src/services/queryExecutionService.ts`, `apps/api/src/services/schemaService.ts`, `apps/api/src/routes/healthRoutes.ts`.
- Downstream dependencies: `dbo.CaseAnswerKey`, `app.VerifyCaseSuspect`, `sequel_learner` vs `sequel_repository` SQL roles, student ZIP packaging (`npm run package:student`).

### Regression Surface
- Related tests:
  - `apps/api/src/services/caseVerificationService.test.ts`
  - `apps/api/src/services/caseAttemptService.test.ts`
  - `apps/api/src/services/case001FullResolution.test.ts`
  - `apps/api/src/services/studentRestrictedTables.test.ts`
  - `apps/api/src/services/databaseIdentityService.test.ts`
  - `apps/api/src/services/schemaService.test.ts`
  - `apps/api/src/repositories/caseRuntimeRepository.test.ts`
  - `scripts/tests/test-student-launcher.ps1`
  - `scripts/tests/test-case-runtime-bootstrap.ps1` (exclusive `SequelCityRuntimeTest_Workspace` runner only)
- User workflows: Case 001 culprit verification, Case 004 killer and mastermind verification, schema explorer table listing, SQL safety restricted-table blocking, health/readiness startup checks, student package build and fresh install.
- Security/data boundaries:
  - `sequel_learner` MUST retain explicit `DENY` on `app.*`, `dbo.CaseAnswerKey`, `dbo.Solution`, and `app.VerifyCaseSuspect`.
  - `app.VerifyCaseSuspect` must return only bounded verification results for the requested `@CaseId` and `@AnswerRole` (never listing all answer-key rows or leaking answers on wrong guesses).
  - Canonical manifest loading must validate identifier names strictly (`^[A-Za-z][A-Za-z0-9_]*$`) and never permit SQL injection or unreviewed dynamic DDL.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Adds a shared manifest file and updates database/API/installer architecture and security boundaries. Tracked `.understand-anything/` artifacts are included in `Allowed:`.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-330-generic-suspect-verification-and-evidence-registry.md`
- `database/evidence-tables.json`
- `database/01-SequelCityCrimesDB - Create DB.sql`
- `database/02-SequelCityCrimesDB - Insert Data.sql`
- `database/03-SequelCityCrimesDB - ForeignKeys.sql`
- `database/README.md`
- `apps/api/src/repositories/caseRuntimeRepository.ts`
- `apps/api/src/repositories/caseRuntimeRepository.test.ts`
- `apps/api/src/services/caseAttemptService.ts`
- `apps/api/src/services/caseAttemptService.test.ts`
- `apps/api/src/services/case001FullResolution.test.ts`
- `apps/api/src/services/caseVerificationService.ts`
- `apps/api/src/services/caseVerificationService.test.ts`
- `apps/api/src/services/studentRestrictedTables.ts`
- `apps/api/src/services/studentRestrictedTables.test.ts`
- `apps/api/src/services/databaseIdentityService.ts`
- `apps/api/src/services/databaseIdentityService.test.ts`
- `scripts/student-package/install-student-database.ps1`
- `scripts/student-package/build-student-tester-package.ps1`
- `scripts/tests/test-student-launcher.ps1`
- `scripts/tests/test-case-runtime-bootstrap.ps1`
- `scripts/tests/fixtures/bootstrap-current-baseline.json`
- `docs/07-api-contracts/case-verification-endpoints.md`
- `docs/08-database/schema-access-rules.md`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-330-generic-verification-registry`)
- `apps/web/**`
- `apps/api/src/services/case004ProgressionService.ts`
- `apps/api/src/services/case001FullResolutionService.ts`
- `database/migrations/**`
- Installed `SequelCityCrimesDB` database, credentials, saved attempts, or recovery backups

## Constraints

- **AGY Branch Ownership:** `main` is owned by Codex agents. Implement, test, and audit this work package in AGY on dedicated branch `agy/wp-330-generic-verification-registry` branched from reviewed `main`. Do not touch `main` or Codex's `planning/release-and-distribution` working tree.
- **Single Test Database Rule:** Any SQL integration testing MUST execute exclusively through `scripts/tests/test-case-runtime-bootstrap.ps1` or `scripts/tests/test-student-launcher.ps1` targeting `SequelCityRuntimeTest_Workspace` with verified backup/restore. Never create per-run database clones or mutate `SequelCityCrimesDB`.
- Maintain strict defense-in-depth: both `studentRestrictedTables.ts` (application layer) and SQL Server `GRANT`/`DENY` (database layer) must enforce the exact same evidence-table boundary derived from `database/evidence-tables.json`.
- Keep `dbo.CaseAnswerKey` hidden from `sequel_learner` and ensure `app.VerifyCaseSuspect` uses parameterized queries only.
- Do not silently overwrite `bootstrap-current-baseline.json`; only update expected `CaseAnswerKey` baseline entries for the intentionally added Case 001 `culprit` row after verifying all other table hashes are unchanged.

## Required Behavior

- **Generic Suspect Verification:**
  - `app.VerifyCaseSuspect(@CaseId, @AnswerRole, @Suspect)` looks up the matching active row in `dbo.CaseAnswerKey` for `(@CaseId, @AnswerRole)` and returns `{ IsCorrect, CaseId, SolvedRole, SuspectPersonId }` (exact case-insensitive trimmed match against the canonical `PersonsOfInterest` name tied to that answer key), returning `IsCorrect = 0` and `SuspectPersonId = NULL` for wrong suspects, unknown cases, or invalid roles without leaking expected answers.
  - `database/02-SequelCityCrimesDB - Insert Data.sql` seeds Case 001's `culprit` entry (`PersonID = 27412`, `Les Eskridge`) into `dbo.CaseAnswerKey` alongside Case 004's `trigger_man` and `mastermind` entries.
  - `CaseAttemptService.verify()` calls `repository.verifyCaseSuspect(caseId, role, suspect)` uniformly for Case 001, Case 004, and future cases, while still enforcing attempt-scoped `ProvenFact` proof linkage before recording verification completion.
  - Existing `dbo.VerifySuspectSubmission` and `app.CheckCase001Suspect` remain functional for backward compatibility during transition.
- **Centralized Evidence Table Registry:**
  - `database/evidence-tables.json` declares the canonical list of public student evidence tables (table name, schema `dbo`, primary key column).
  - `studentRestrictedTables.ts`, `databaseIdentityService.ts`, and `install-student-database.ps1` read their public evidence table lists from `database/evidence-tables.json` with strict identifier validation and fail-closed error handling if the manifest is missing or malformed.
  - `build-student-tester-package.ps1` includes `database/evidence-tables.json` in generated student tester packages.

## Acceptance Criteria

- [ ] `app.VerifyCaseSuspect` verifies Case 001 (`case-001`, `culprit`), Case 004 (`case-004`, `trigger_man`), and Case 004 (`case-004`, `mastermind`) accurately, and fails closed on wrong suspects, cross-case mismatches, and unknown roles without leaking answer-key data.
- [ ] `sequel_learner` is denied `SELECT` on `dbo.CaseAnswerKey` and denied `EXECUTE` on `app.VerifyCaseSuspect`; `sequel_repository` has `EXECUTE` on `app.VerifyCaseSuspect`.
- [ ] `database/evidence-tables.json` is the single source of truth read by `studentRestrictedTables.ts`, `databaseIdentityService.ts`, and `install-student-database.ps1`, and is included by `build-student-tester-package.ps1`.
- [ ] Negative-path tests verify rejection of malformed/invalid table identifiers in the registry, cross-case suspect spoofing, and unproved theory guessing.
- [ ] API unit tests, launcher safety tests (`test-student-launcher.ps1`), and exclusive workspace SQL bootstrap verification (`test-case-runtime-bootstrap.ps1`) pass cleanly with workspace restored and backups preserved.
- [ ] No files outside `Allowed:` were modified, `main` was untouched, and `SequelCityCrimesDB` was not modified.

## Code Prompt

Implement WP-330 on dedicated AGY branch `agy/wp-330-generic-verification-registry` (branched from reviewed `main`).

Scope:
- Modify only the files listed under `Allowed:`.
- Create `database/evidence-tables.json` as the canonical public evidence table registry and wire `studentRestrictedTables.ts`, `databaseIdentityService.ts`, `install-student-database.ps1`, and `build-student-tester-package.ps1` to consume it with strict identifier validation.
- Add `app.VerifyCaseSuspect(@CaseId, @AnswerRole, @Suspect)` to `database/01-SequelCityCrimesDB - Create DB.sql`, seed Case 001 `culprit` into `dbo.CaseAnswerKey` in `database/02-SequelCityCrimesDB - Insert Data.sql`, and grant `EXECUTE` only to `sequel_repository` in `database/03-SequelCityCrimesDB - ForeignKeys.sql`.
- Add `verifyCaseSuspect` to `caseRuntimeRepository.ts` and unify `CaseAttemptService.verify()` while keeping backward compatibility for `dbo.VerifySuspectSubmission` / `app.CheckCase001Suspect`.
- Add/update API unit tests, non-SQL launcher fixtures, and exclusive-workspace SQL bootstrap tests; update `database/README.md` and API/DB docs; refresh Understand graph artifacts before audit.

Constraints:
- Never touch `main` or `SequelCityCrimesDB`. Use only the exclusive `SequelCityRuntimeTest_Workspace` runner for SQL tests.
- Do not commit, merge, or push without explicit human authorization.

Return:
- Exact changed files, commands executed with results, SQL/security verification evidence, and any limitations.

## Audit Prompt

Independently audit WP-330 against SSOT and this work package on an isolated worktree of `agy/wp-330-generic-verification-registry`.

Verify:
- `app.VerifyCaseSuspect` security boundaries (`sequel_learner` DENY, no answer leakage, cross-case isolation, attempt-earned `ProvenFact` enforcement).
- Single-source-of-truth evidence table registry across API, installer, and packager, including negative-path invalid-identifier rejection.
- Baseline fingerprint changes are strictly limited to the intentional `CaseAnswerKey` addition.
- Single-test-database rule compliance, Simplicity Check, `Allowed:` file scope, untouched `main`, and refreshed Understand graph integrity.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path checks, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

## Audit Results

## Final Decision
