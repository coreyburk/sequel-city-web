# WP-333 Modular Case Seed Scripts and Per-Case Integrity Validation

## Objective

Decompose case-specific authoring definitions and case-specific evidence rows out of the monolithic 40,851-line `database/02-SequelCityCrimesDB - Insert Data.sql` into modular per-case SQL files under `database/cases/`, and replace fragile whole-table row-count lock-in with clean separation between core world-data integrity and per-case authoring manifests so instructors can author new cases sustainably.

## Scope

### In Scope
- **Modular Per-Case SQL Structure (`database/cases/`):**
  - Extract current case authoring definitions (`app.CaseDefinition`, `app.CaseStep`, `app.CaseStepPrerequisite`, `app.CaseFactDefinition`, `app.CaseBriefingFact`, `app.CaseStepFactBinding`) and case-specific evidence/answer rows into dedicated modular SQL scripts:
    - `database/cases/case-001.sql`
    - `database/cases/case-004.sql`
    - `database/cases/manifest.json` (ordered list of active case seed modules and expected case/version identifiers).
  - Keep `database/02-SequelCityCrimesDB - Insert Data.sql` focused on shared Sequel City world evidence tables (or provide a deterministic PowerShell assembly/execution path in `scripts/student-package/install-student-database.ps1` and `scripts/student-package/build-student-tester-package.ps1` that loads shared world data followed by `database/cases/*.sql` in manifest order).
  - Preserve **byte-for-byte / row-for-row identical** fresh-build database state for the current Case 001 and Case 004 releases when executed through `install-student-database.ps1` and `test-case-runtime-bootstrap.ps1`.
- **Sustainable Per-Case Integrity Validation:**
  - Refactor `scripts/tests/test-case-runtime-bootstrap.ps1` and its fixture structure (`scripts/tests/fixtures/bootstrap-current-baseline.json`, `bootstrap-current-authoring-baseline.json`) so:
    - Core shared-world tables are validated for schema/foreign-key integrity and baseline records without breaking merely because an instructor adds a new case module (`database/cases/case-002.sql`) with additional `CrimeSceneReport` / `InterviewLog` / `CaseDefinition` rows.
    - Each case module is validated independently against its own per-case authoring contract and `validateCaseContent()` checks (referential integrity, reachability, no cycles, spoiler checks, valid validators).
- **Packaging & Documentation:**
  - Update `scripts/student-package/build-student-tester-package.ps1` to include `database/cases/**` in generated student tester packages.
  - Update `database/README.md` and `docs/15-case-plans/CASE-RUNTIME-BOOTSTRAP-RUNBOOK.md` to document the modular case-file workflow and execution order.
- **Simplicity Check:** Uses plain SQL files + one small JSON manifest + existing PowerShell bootstrap scripts. No new database migration framework, ORM, Node build plugin, or external dependencies.

### Out of Scope
- Changing Case 001 or Case 004 narrative text, clue logic, or database schema DDL (beyond modularizing where existing inserts live).
- Authoring new Case 002–007 stories or data.
- Modifying or rebuilding the installed classroom database `SequelCityCrimesDB`.
- Changing legacy upgrade migration scripts under `scripts/student-package/migrations/`.

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`, WP-315, WP-316, WP-321) touched `database/02-SequelCityCrimesDB - Insert Data.sql`, `scripts/student-package/`, and bootstrap fixtures. Source verified directly.
- Analysis performed: Required tier (database bootstrap structure, installer scripts, packaging, test harness). Inspected `database/02-SequelCityCrimesDB - Insert Data.sql`, `database/README.md`, `scripts/student-package/install-student-database.ps1`, `scripts/student-package/build-student-tester-package.ps1`, `scripts/tests/test-case-runtime-bootstrap.ps1`, and `scripts/tests/test-student-launcher.ps1`.

### Affected Architecture
- Layers: Canonical database seed scripts (`database/`, `database/cases/`), student installer & packager (`scripts/student-package/`), SQL bootstrap & launcher test harnesses (`scripts/tests/`), database documentation (`database/README.md`, `docs/15-case-plans/`).
- Primary files/components:
  - `database/02-SequelCityCrimesDB - Insert Data.sql`
  - `database/cases/manifest.json` (new)
  - `database/cases/case-001.sql` (new)
  - `database/cases/case-004.sql` (new)
  - `scripts/student-package/install-student-database.ps1`
  - `scripts/student-package/build-student-tester-package.ps1`
  - `scripts/tests/test-case-runtime-bootstrap.ps1`
  - `scripts/tests/fixtures/bootstrap-current-baseline.json`
  - `scripts/tests/fixtures/bootstrap-current-authoring-baseline.json`
- Upstream consumers: `Start-SequelDetective.cmd` -> `scripts/student-package/start-student-package.ps1` -> `install-student-database.ps1`, `npm run package:student` -> `build-student-tester-package.ps1`.
- Downstream dependencies: `app.CheckEvidenceManifest`, `app.CheckCase001EvidenceManifest`, `app.CheckCase004EvidenceManifest`, `03-SequelCityCrimesDB - ForeignKeys.sql` (`WITH CHECK` foreign keys), `apps/api/src/services/databaseIdentityService.ts`.

### Regression Surface
- Related tests:
  - `scripts/tests/test-student-package-script-shims.ps1`
  - `scripts/tests/test-student-launcher.ps1` (unit/safety mode AND `-SqlIntegration -PackageLaunch` through exclusive workspace)
  - `scripts/tests/test-case-runtime-bootstrap.ps1` (exclusive `SequelCityRuntimeTest_Workspace` runner only)
- User workflows: Fresh database installation from source and from extracted student tester ZIP, repeat launcher startup without mutating existing DB, Case 001 and Case 004 full bootstrap parity, adding a temporary synthetic `database/cases/case-999.sql` module in a test without breaking core world checks.
- Security/data boundaries:
  - `install-student-database.ps1` must validate `database/cases/manifest.json` paths strictly (relative to `database/cases/`, no path traversal `..`, `.sql` extension only, bounded section markers preserved) and must never run fresh-install scripts against an already-installed database.
  - Foreign key `WITH CHECK` enforcement in `03-SequelCityCrimesDB - ForeignKeys.sql` must remain active and pass after modular seed execution.
  - All existing `ProtectReleased*` immutability triggers and `sequel_learner` permissions must remain unchanged.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Restructures canonical database seed layout and installer/packager/test scripts. Tracked `.understand-anything/` artifacts are included in `Allowed:`.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-333-modular-case-seed-scripts-and-validation.md`
- `database/02-SequelCityCrimesDB - Insert Data.sql`
- `database/cases/**`
- `database/README.md`
- `scripts/student-package/install-student-database.ps1`
- `scripts/student-package/build-student-tester-package.ps1`
- `scripts/tests/test-case-runtime-bootstrap.ps1`
- `scripts/tests/test-student-launcher.ps1`
- `scripts/tests/fixtures/bootstrap-current-baseline.json`
- `scripts/tests/fixtures/bootstrap-current-authoring-baseline.json`
- `docs/15-case-plans/CASE-RUNTIME-BOOTSTRAP-RUNBOOK.md`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-333-modular-case-seeds`)
- `apps/api/**`
- `apps/web/**`
- `database/01-SequelCityCrimesDB - Create DB.sql`
- `database/03-SequelCityCrimesDB - ForeignKeys.sql`
- `database/migrations/**`
- `scripts/student-package/migrations/**`
- Installed `SequelCityCrimesDB` database, credentials, saved attempts, or recovery backups

## Constraints

- **AGY Branch Ownership & Coordination:** `main` is owned by Codex agents. Implement, test, and audit on dedicated AGY branch `agy/wp-333-modular-case-seeds` branched from reviewed `main`. Note: Codex has in-progress edits to `database/02-SequelCityCrimesDB - Insert Data.sql` and bootstrap fixtures on `planning/release-and-distribution` (WP-325 / WP-327); rebase cleanly after those integrate into `main` (or keep case extraction isolated to clear marker boundaries) to prevent merge conflicts.
- **Single Test Database Rule:** Execute SQL bootstrap/launcher integration tests ONLY via the exclusive `SequelCityRuntimeTest_Workspace` runner (`test-case-runtime-bootstrap.ps1` and `test-student-launcher.ps1`). Never create per-run clones and never touch `SequelCityCrimesDB`.
- Preserve exact row-for-row fresh-build parity for current Case 001 and Case 004 data so existing manifests (`CheckEvidenceManifest`, `CheckCase001EvidenceManifest`, `CheckCase004EvidenceManifest`) pass unchanged.
- Do not introduce path-traversal risks or arbitrary script execution in `database/cases/manifest.json` loading.

## Required Behavior

- **Modular Case Extraction:**
  - `database/cases/manifest.json` lists ordered case seed files (`case-001.sql`, `case-004.sql`) with `caseId` and `contentVersion`.
  - `database/cases/case-001.sql` contains Case 001's current case-specific evidence rows and `app.*` authoring records (`CaseDefinition`, `CaseStep`, `CaseStepPrerequisite`, `CaseFactDefinition`, `CaseBriefingFact`, `CaseStepFactBinding`).
  - `database/cases/case-004.sql` contains Case 004's current `app.*` authoring records (and clearly separated case-specific evidence/answer rows if cleanly extractable without altering shared-world IDs).
  - `database/02-SequelCityCrimesDB - Insert Data.sql` retains shared Sequel City world evidence tables and removes the extracted duplicate case-definition blocks.
- **Installer & Packager Integration:**
  - `install-student-database.ps1` executes `01` -> `02` -> each validated `database/cases/*.sql` entry in manifest order -> `03` during guarded fresh install, enforcing strict relative-path and `.sql` validation and failing closed if any manifest entry is missing or invalid.
  - `build-student-tester-package.ps1` copies `database/cases/**` into the student tester package and verifies zero excluded files are included.
- **Per-Case Integrity Validation:**
  - `test-case-runtime-bootstrap.ps1` verifies: (1) core world-table baseline integrity, (2) per-case authoring & evidence checks keyed by `caseId` + `contentVersion`, and (3) a negative/additive test proving an extra synthetic case module can be validated without breaking unrelated tables or existing cases.

## Acceptance Criteria

- [ ] `database/cases/manifest.json`, `database/cases/case-001.sql`, and `database/cases/case-004.sql` exist and are cleanly separated from the shared world seed in `02-SequelCityCrimesDB - Insert Data.sql`.
- [ ] Guarded fresh bootstrap on `SequelCityRuntimeTest_Workspace` produces exact parity for Case 001 and Case 004, passing all foreign key `WITH CHECK` constraints, SQL evidence manifests, and `validateCaseContent()`.
- [ ] `install-student-database.ps1` rejects malformed manifests, missing case files, and path-traversal entries (`..`, absolute paths, non-`.sql` paths) in unit/safety fixtures (`test-student-launcher.ps1`).
- [ ] `build-student-tester-package.ps1` packages `database/cases/**` accurately, and the packaged fresh-install verification passes.
- [ ] `test-case-runtime-bootstrap.ps1` validates core world integrity separately from per-case manifests so adding a future case module does not require brittle global row-count rewrites.
- [ ] `database/README.md` and `CASE-RUNTIME-BOOTSTRAP-RUNBOOK.md` accurately describe the modular seed workflow.
- [ ] No files outside `Allowed:` were modified, `main` was untouched, `SequelCityCrimesDB` was untouched, and the test workspace was restored with backups preserved.

## Code Prompt

Implement WP-333 on dedicated AGY branch `agy/wp-333-modular-case-seeds` (branched from reviewed `main`).

Scope:
- Modify only the files listed under `Allowed:`.
- Extract current Case 001 and Case 004 authoring definitions (and case-specific seed blocks where safe) from `database/02-SequelCityCrimesDB - Insert Data.sql` into `database/cases/case-001.sql`, `database/cases/case-004.sql`, and `database/cases/manifest.json`.
- Update `install-student-database.ps1` (with strict manifest/path validation) and `build-student-tester-package.ps1` to execute and package `database/cases/**`.
- Refactor `test-case-runtime-bootstrap.ps1` and its baseline fixtures to decouple core world-table validation from per-case authoring/evidence manifests; add negative-path manifest safety tests to `test-student-launcher.ps1`.
- Update `database/README.md` and `CASE-RUNTIME-BOOTSTRAP-RUNBOOK.md`; run shims, launcher safety suite, and exclusive-workspace bootstrap verification; refresh Understand graph artifacts before audit.

Constraints:
- Preserve exact Case 001 / Case 004 fresh-build parity.
- Never touch `main` or `SequelCityCrimesDB`; use only the exclusive `SequelCityRuntimeTest_Workspace` runner.
- Do not commit, merge, or push without explicit human authorization.

Return:
- Exact changed files, commands executed with results, fresh-build parity evidence, and any limitations.

## Audit Prompt

Independently audit WP-333 against SSOT and this work package on an isolated worktree of `agy/wp-333-modular-case-seeds`.

Verify:
- Exact fresh-build parity for Case 001 and Case 004 (no lost rows, broken FKs, or weakened manifests).
- Manifest path-traversal / malformed-entry negative-path protections in `install-student-database.ps1`.
- Student package inclusion/exclusion checks and single-test-database compliance.
- Documentation accuracy, Simplicity Check, `Allowed:` file scope, untouched `main`, and refreshed graph integrity.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, negative-path checks, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

## Audit Results

## Final Decision
