# WP-331 Declarative Parameterized Validator Engine

## Objective

Enable instructors to author complete new cases (such as Case 002+) using database content rows (`app.CaseStep`, `ValidatorParametersJson`, and `app.CaseStepFactBinding`) without writing bespoke TypeScript validator modules or adding case-specific `if/else` branches to `caseAttemptService.ts`, while strictly preserving deterministic backend validation, canonical row verification, and zero arbitrary script/SQL execution.

## Scope

### In Scope
- Design and implement a new bounded, allowlisted validator engine module `apps/api/src/services/declarativeValidatorService.ts` supporting typed, schema-validated generic validators:
  - `generic.row-match` (`mode: "log" | "query"`): validates a single canonical row (or isolated result set) against typed column predicates (literal expected value, earned fact reference, briefing fact reference, case-insensitive substring/prefix/regex-free token set, or numeric range) and emits declared `ProvenFact` outputs matching `app.CaseStepFactBinding`.
  - `generic.collection-match` (`mode: "log"`): validates multi-item evidence collection across one or more logged canonical rows (by distinct key column or distinct named clue category definitions) up to a declared `requiredCount`, emitting declared per-item facts.
  - `generic.verify-suspect` (`mode: "verify"`): specifies `answerRole` and the required earned `ProvenFact` key/column linkage checked against `app.VerifyCaseSuspect` (building on WP-330; can also support an adapter if run before WP-330).
- Update `apps/api/src/services/caseContentValidationService.ts` so:
  - Generic validators (`generic.*`) require valid, strictly typed `ValidatorParametersJson` conforming to the allowlisted schema (rejecting unknown keys, executable code/SQL strings, unsupported operators, non-public evidence tables, or outputs not registered in `app.CaseStepFactBinding` / `app.CaseFactDefinition`).
  - Existing `case001.*` and `case004.*` validators continue requiring `{}` for full backward compatibility with immutable released versions.
- Wire `apps/api/src/services/caseAttemptService.ts` to dispatch `generic.*` steps through `declarativeValidatorService.ts` using canonical database row verification (generalizing `canonical004` into a case-neutral `verifyCanonicalRows` helper against public evidence tables) and exposing generic `task.collection` counts from `ValidatorParametersJson`.
- Prove no-TypeScript-required authoring with an end-to-end synthetic fixture case in `apps/api/src/services/declarativeValidatorService.test.ts` and `apps/api/src/services/caseRuntimeAuthoring.test.ts` (multi-step log -> fact chaining -> collection -> suspect verify) using only `CaseContent` records and `generic.*` validators.
- Document the allowlisted `ValidatorParametersJson` schema and authoring rules in `docs/15-case-plans/CASE-RUNTIME-CONTRACTS.md` and `docs/15-case-plans/CASE-RUNTIME-AUTHORING-GUIDE.md`.
- **Simplicity Check:** Keeps the validator surface strictly declarative and small (3 allowlisted generic handlers with a fixed JSON schema). Does **not** introduce a scripting language, expression evaluator, dynamic SQL execution, or external schema-validation dependency.

### Out of Scope
- Migrating already-released immutable Case 001 v3 or Case 004 v2 database rows away from their existing `case001.*` / `case004.*` validators (they remain supported with 100% parity).
- Multi-table `JOIN` / `GROUP BY` proof validation and parallel DAG task selection (owned by WP-332).
- Modularizing `database/02-SequelCityCrimesDB - Insert Data.sql` (owned by WP-333).
- Frontend UI redesign or admin authoring UI.

## Impact Analysis

### Understand Status
- Graph available: Yes (`.understand-anything/knowledge-graph.json`, `fingerprints.json`, `meta.json`).
- Baseline commit: `c49b1f3203ba4fd0a1d2055712a1dac140535ee0` (2026-10-29).
- Freshness assessment: `Structurally stale; regenerate before relying on scope` — accepted commits through `main` (`d435d1d`, WP-319 and WP-321) modified `caseAttemptService.ts`, `caseRuntimeRepository.ts`, and `case001FullResolutionService.ts`. Source verified directly.
- Analysis performed: Required tier (new backend service module, cross-module progression architecture, authoring validation, canonical proof boundaries). Inspected `apps/api/src/services/caseContentValidationService.ts`, `apps/api/src/services/caseAttemptService.ts`, `apps/api/src/services/queryExecutionService.ts`, `apps/api/src/services/case001FullResolutionService.ts`, `apps/api/src/services/case004ProgressionService.ts`, and `apps/api/src/types/caseRuntime.ts`.

### Affected Architecture
- Layers: Backend progression & authoring validation services (`apps/api/src/services/`), runtime types (`apps/api/src/types/`), API unit/authoring tests, authoring contract documentation (`docs/15-case-plans/`).
- Primary files/components:
  - `apps/api/src/services/declarativeValidatorService.ts` (new module)
  - `apps/api/src/services/declarativeValidatorService.test.ts` (new tests)
  - `apps/api/src/services/caseContentValidationService.ts`
  - `apps/api/src/services/caseAttemptService.ts`
  - `apps/api/src/services/queryExecutionService.ts` (case-neutral canonical row reader for allowlisted public evidence tables)
  - `apps/api/src/types/caseRuntime.ts`
- Upstream consumers: `apps/api/src/routes/caseRuntimeRoutes.ts`, `apps/api/src/repositories/caseRuntimeRepository.ts` (calls `validateCaseContent` on load), `apps/api/src/services/queryAttemptFeedbackService.ts`.
- Downstream dependencies: `studentRestrictedTables.ts` (or WP-330's centralized evidence table registry), `caseVerificationService.ts` / `caseRuntimeRepository.verifyCaseSuspect`, `app.CaseStep`, `app.CaseStepFactBinding`, `app.AttemptEvidenceItem`, `app.AttemptStepEvidence`.

### Regression Surface
- Related tests:
  - `apps/api/src/services/declarativeValidatorService.test.ts` (new)
  - `apps/api/src/services/caseContentValidationService.test.ts`
  - `apps/api/src/services/caseAttemptService.test.ts`
  - `apps/api/src/services/caseRuntimeAuthoring.test.ts`
  - `apps/api/src/services/case001FullResolution.test.ts`
  - `apps/api/src/services/case004ProgressionService.test.ts`
  - `apps/api/src/services/queryExecutionService.test.ts`
- User workflows: Existing Case 001 v3 and Case 004 v2 end-to-end progression, synthetic declarative case authoring and playthrough (query -> log -> fact binding -> collection -> verify), malformed authoring rejection at load/validation time.
- Security/data boundaries:
  - `ValidatorParametersJson` MUST NEVER be returned to the browser in `AttemptSnapshot` or dossier responses (zero spoiler leakage).
  - No `eval`, `Function`, dynamic JS, or raw SQL predicates allowed in `ValidatorParametersJson`.
  - Canonical database row verification MUST execute against allowlisted public evidence tables before any declarative predicate evaluates returned rows (preventing `SELECT '1080' AS CrimeID` literal spoofing).
  - Table and column names in `ValidatorParametersJson` must pass strict allowlist and identifier checks.

### Graph Update Decision
- Regeneration required: Yes.
- Rationale: Adds a new backend service module and modifies core progression/validation imports. Include the four tracked `.understand-anything/` artifacts in `Allowed:`.

## Files Allowed to Change

Allowed:

- `docs/01-work-packages/WP-331-declarative-parameterized-validator-engine.md`
- `apps/api/src/services/declarativeValidatorService.ts`
- `apps/api/src/services/declarativeValidatorService.test.ts`
- `apps/api/src/services/caseContentValidationService.ts`
- `apps/api/src/services/caseContentValidationService.test.ts`
- `apps/api/src/services/caseAttemptService.ts`
- `apps/api/src/services/caseAttemptService.test.ts`
- `apps/api/src/services/caseRuntimeAuthoring.test.ts`
- `apps/api/src/services/queryExecutionService.ts`
- `apps/api/src/services/queryExecutionService.test.ts`
- `apps/api/src/types/caseRuntime.ts`
- `docs/15-case-plans/CASE-RUNTIME-CONTRACTS.md`
- `docs/15-case-plans/CASE-RUNTIME-AUTHORING-GUIDE.md`
- `.understand-anything/knowledge-graph.json`
- `.understand-anything/fingerprints.json`
- `.understand-anything/meta.json`
- `.understand-anything/intermediate/scan-result.json`
- `docs/00-ssot/END-OF-DAY-HANDOFF.md` (accepted closeout only)

Do Not Modify:

- `main` branch (owned by Codex agents; implement on dedicated AGY branch `agy/wp-331-declarative-validator-engine`)
- `apps/web/**`
- `database/**`
- `scripts/student-package/**`
- `apps/api/src/services/case001FullResolutionService.ts`
- `apps/api/src/services/case004ProgressionService.ts`
- `package.json`, `package-lock.json`

## Constraints

- **AGY Branch Ownership:** `main` is owned by Codex agents. Implement, test, and audit on dedicated AGY branch `agy/wp-331-declarative-validator-engine` (recommended sequencing: after WP-330 is reviewed/available, or cleanly decoupled via repository verification interface). Do not touch `main` or `planning/release-and-distribution`.
- **SSOT Architecture Compliance:** Follow `CASE-RUNTIME-CONTRACTS.md` and `SSOT-Architecture.md`: `ValidatorKey` remains an allowlisted backend handler set; `ValidatorParametersJson` is strictly typed, declarative configuration — never executable code or arbitrary evaluation SQL.
- Zero regression to existing `case001.*` and `case004.*` handlers and immutable content versions.
- Never expose `ValidatorParametersJson` in any client-facing API response.
- No new npm dependencies and no database schema changes required (leverages the existing `app.CaseStep.ValidatorParametersJson` column).

## Required Behavior

- **Declarative Schema Validation (`validateDeclarativeValidatorParams`):**
  - Validates `generic.row-match`, `generic.collection-match`, and `generic.verify-suspect` parameter objects:
    - `table`: must be an allowlisted public student evidence table (omitted for `generic.verify-suspect`).
    - `keyColumn`: valid identifier column used for canonical row verification and item identity.
    - `predicates`: typed array of declarative checks (`equals`, `equalsFact`, `equalsBriefing`, `startsWith`, `includesAny`, `between`, `notEmpty`) over named columns.
    - `requiredCount` (for `generic.collection-match`): positive integer >= 1, with optional named clue `categories` (`{ key, column, includesAny }[]`) when distinct thematic clues are collected.
    - `emitFacts`: array of `{ factKey, label, fromColumn | fromCategory, keySuffixColumn? }` cross-checked against `app.CaseFactDefinition` and `app.CaseStepFactBinding` (`BindingUse = 'output'`).
    - `verify`: `{ answerRole, requiredPersonIdFactKey }` for `generic.verify-suspect`.
  - Rejects unknown fields, invalid table/column identifiers, missing fact bindings, or invalid predicate types at `validateCaseContent()` time.
- **Canonical Verification & Evaluation:**
  - Generalize canonical row lookup in `queryExecutionService.ts` so any allowlisted public student evidence table can be canonically verified by key column (blocking projected literal spoofing in learner SQL).
  - `CaseAttemptService` evaluates `generic.*` steps through `declarativeValidatorService.ts` for both query-mode and log-mode steps, records durable `AttemptEvidenceItem` / `AttemptStepEvidence`, exposes `task.collection` `{ accepted, required }` generically, and enforces `generic.verify-suspect` proof linkage during `verify()`.
- **Authoring Proof:**
  - A synthetic 4-step fixture case (single-row lookup -> fact-chained log -> 2-item collection -> suspect verification) authored strictly as `CaseContent` JSON/records passes `validateCaseContent()` and executes end-to-end through `CaseAttemptService` without adding any case-specific TypeScript handler.

## Acceptance Criteria

- [ ] `declarativeValidatorService.ts` implements strictly typed validation and evaluation for `generic.row-match`, `generic.collection-match`, and `generic.verify-suspect` with zero arbitrary code or SQL execution.
- [ ] `validateCaseContent()` validates `generic.*` `ValidatorParametersJson` strictly (failing closed on unknown keys, non-allowlisted tables, invalid column identifiers, or unbound fact outputs) while preserving `{}` validation for existing `case001.*` and `case004.*` steps.
- [ ] `CaseAttemptService` evaluates `generic.*` steps with canonical row verification, literal-projection spoofing protection, durable evidence collection, and spoiler-free snapshots (`ValidatorParametersJson` never serialized to clients).
- [ ] A synthetic multi-step fixture case authored purely with `CaseContent` records and `generic.*` validators passes full progression and negative-path tests (wrong row, spoofed literal, missing prerequisite fact, duplicate log, wrong suspect) without any case-specific backend code.
- [ ] All existing Case 001 and Case 004 API tests pass with zero regression; API TypeScript build/typecheck passes.
- [ ] `CASE-RUNTIME-CONTRACTS.md` and `CASE-RUNTIME-AUTHORING-GUIDE.md` document the declarative validator contract accurately.
- [ ] No files outside `Allowed:` were modified, and `main` was untouched.

## Code Prompt

Implement WP-331 on dedicated AGY branch `agy/wp-331-declarative-validator-engine` (branched from reviewed `main`, or stacked on `agy/wp-330-generic-verification-registry` if WP-330 is ready).

Scope:
- Modify only the files listed under `Allowed:`.
- Implement `apps/api/src/services/declarativeValidatorService.ts` with strict schema validation and deterministic evaluation for `generic.row-match`, `generic.collection-match`, and `generic.verify-suspect`.
- Generalize canonical public-table row verification in `queryExecutionService.ts` and integrate `generic.*` dispatch into `caseContentValidationService.ts` and `caseAttemptService.ts`.
- Add comprehensive positive and negative unit/authoring tests (including a full synthetic fixture case authored with zero case-specific TypeScript) and update authoring docs.
- Run API tests and typecheck; refresh Understand graph artifacts before audit.

Constraints:
- Never introduce `eval`, dynamic JS, arbitrary evaluation SQL, or external dependencies.
- Never expose `ValidatorParametersJson` in client snapshots.
- Preserve 100% parity for existing `case001.*` and `case004.*` handlers.
- Do not touch `main` or databases; do not commit, merge, or push without authorization.

Return:
- Exact changed files, commands executed with results, synthetic case proof summary, and any limitations.

## Audit Prompt

Independently audit WP-331 against SSOT and this work package on an isolated worktree of `agy/wp-331-declarative-validator-engine`.

Verify:
- Strict allowlist and schema enforcement in `ValidatorParametersJson` (no arbitrary code/SQL, no non-public tables, no unbound facts).
- Canonical row verification and literal-projection spoofing resistance on all `generic.*` paths.
- Zero spoiler leakage (`ValidatorParametersJson` absent from snapshots/dossiers/errors).
- Full Case 001 and Case 004 regression parity and passing synthetic case proof.
- Simplicity Check, `Allowed:` scope compliance, untouched `main`, and refreshed Understand graph integrity.

Output:
- Verdict: PASS, FAIL, or BLOCKED
- Findings, adversarial negative-path checks, regressions, and drift risks. Leave final acceptance to the human.

## Code Results

## Audit Results

## Final Decision
