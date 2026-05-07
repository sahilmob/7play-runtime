# Monorepo Migration Plan

## Summary

Move the repo to a PNPM workspace monorepo before the language frontend phase.

The main reasons are:

- templates are already a shared concern between demo and compiler/tests
- the future language frontend should be a separate package
- the demo should consume real packages instead of source-relative internals
- compiler, domain/core logic, and frontend tooling are now distinct products

This migration should happen after Phase 1 testing has started, but before Langium work begins.

## Target Structure

```txt
apps/
  demo/

packages/
  core/
  compiler/
  templates/
  testing/           # optional later
  language/          # later
  language-server/   # later

pnpm-workspace.yaml
tsconfig.base.json
```

## Package Responsibilities

### `packages/core`

Owns the canonical domain/runtime-agnostic logic:

- domain AST / IR
- schema/types that still define canonical input shape
- semantic validation
- normalization/desugaring
- diagnostics types and semantic query APIs
- registry-driven metadata for components/systems/expressions

Rules:

- must not depend on demo code
- must not depend on Langium-specific code
- should stay independent of JS bundling/runtime-preview concerns

### `packages/compiler`

Owns runtime-specific code generation:

- `compile()`
- KAPLAY/JS codegen
- HTML/JS bundling adapters
- compile-time integration with normalized/core AST

Rules:

- depends on `@7play/core`
- must not depend on demo
- should not own canonical domain semantics

### `packages/templates`

Owns reusable authored examples and fixtures:

- demo templates
- shared sample playable ads
- future fixture catalog used by tests and demo

Rules:

- depends only on `@7play/core` types if needed
- must not depend on compiler
- should be the single source of truth for shared templates

### `apps/demo`

Owns the browser app:

- Monaco/editor UI
- preview iframe/runtime shell
- asset picker and editor-specific UI
- visual-builder integration later

Rules:

- consumes `@7play/compiler`, `@7play/templates`, and `@7play/core`
- should not be imported by any package

### Future `packages/language`

Owns the Langium frontend:

- grammar
- generated language services
- lowering from Langium/frontend AST to domain AST
- frontend-specific parse/validation integration

Rules:

- depends on `@7play/core`
- must not bypass the domain AST and compiler architecture

### Future `packages/language-server`

Owns LSP packaging and transport:

- LSP entrypoint
- editor/server wiring
- reuse of diagnostics and semantic services

Rules:

- depends on `@7play/language` and `@7play/core`
- should not own domain semantics itself

## Migration Phases

### Phase 1 — Workspace Scaffolding

Add workspace infrastructure without moving much code yet.

Work:

- add `pnpm-workspace.yaml`
- add root `tsconfig.base.json`
- keep root `package.json` as the workspace/task entrypoint
- define consistent package naming:
  - `@7play/core`
  - `@7play/compiler`
  - `@7play/templates`
  - `@7play/demo`

Cleanup:

- centralize shared TS compiler options in `tsconfig.base.json`
- keep app-specific TS config separate from library TS configs
- keep path aliases package-oriented rather than source-relative

Acceptance criteria:

- workspace installs and root scripts still work
- no functional behavior change yet

### Phase 2 — Move the Demo to `apps/demo`

Move the current demo app out of the root package layout first.

Work:

- move `demo/` under `apps/demo/`
- keep the Vite app behavior unchanged
- update root scripts to delegate to the new app location

Cleanup:

- remove assumptions in configs/scripts that demo lives at repo root
- make demo import from packages where possible, but do not force all refactors in the same step

Acceptance criteria:

- demo dev/build still work from the workspace
- no package depends on demo code

### Phase 3 — Extract `packages/core`

Create the canonical shared package before splitting compiler/frontend concerns further.

Work:

- move domain/schema/types into `packages/core`
- move validation into `packages/core`
- move normalization into `packages/core`
- move diagnostics-related types/helpers into `packages/core`

Cleanup:

- replace source-relative imports with `@7play/core`
- keep a small explicit public surface
- ensure `core` contains no browser/demo dependencies

Acceptance criteria:

- tests for validation/normalization run against `@7play/core`
- compiler can consume `@7play/core` without circular dependencies

### Phase 4 — Extract `packages/compiler`

Move compiler/codegen into its own package.

Work:

- move `compile()` and codegen into `packages/compiler`
- move bundler helpers into `packages/compiler`
- make `@7play/compiler` depend on `@7play/core`

Cleanup:

- remove domain-logic ownership from compiler package
- keep compile API explicit and narrow
- ensure compiler tests run against package imports

Acceptance criteria:

- current compile flow still works
- demo can consume `@7play/compiler`
- compiler tests pass after package extraction

### Phase 5 — Extract `packages/templates`

Move templates into a dedicated shared package.

Work:

- move current shared templates into `packages/templates`
- update demo to consume `@7play/templates`
- update tests to consume the same templates/fixtures

Cleanup:

- eliminate duplicated template definitions
- make templates a first-class reusable artifact

Acceptance criteria:

- demo and tests use the same template package
- templates are no longer app-owned files

### Phase 6 — Test and Script Consolidation

Make the workspace feel coherent before adding the language package.

Work:

- split test ownership by package
- keep root scripts for:
  - build
  - test
  - demo
- optionally add package-level scripts where useful

Cleanup:

- classify tests by package responsibility
- share only the minimum helpers/fixtures needed
- do not create a `testing` package unless duplication becomes real

Acceptance criteria:

- root CI-style commands work
- package boundaries are reflected in test boundaries

### Phase 7 — Add `packages/language` Later

Do this only after the monorepo split is stable.

Work:

- add Langium grammar/frontend package
- lower into `@7play/core` domain AST
- keep JSON/domain pipeline intact during introduction

Cleanup:

- do not let Langium types leak into `core`
- do not bypass normalization/validation/codegen boundaries

Acceptance criteria:

- language package is additive
- current JSON/domain tooling still works during migration

## Cleanup Rules During Migration

- Do not move everything at once.
- Keep each phase behavior-preserving unless the phase explicitly targets architecture cleanup.
- Remove source-relative cross-cutting imports as packages are introduced.
- Avoid making `core` a dumping ground; keep runtime-specific logic in `compiler`.
- Avoid introducing `language` before package boundaries are stable.
- Avoid duplicate template ownership during and after the split.

## Test Plan

- After each migration phase, verify:
  - root typecheck
  - root tests
  - demo build
  - compiler package tests
  - core package tests
- Add regression tests when package extraction changes import boundaries or public APIs.
- Add at least one integration test that uses:
  - shared template
  - normalization
  - compile output

## Assumptions and Defaults

- PNPM workspaces are the package manager/workspace model.
- The current JSON/domain model remains canonical during the migration.
- Langium is deferred until after the monorepo split.
- `packages/testing` should not be created immediately; add it only if test helper duplication becomes significant.
- The first essential packages are:
  - `core`
  - `compiler`
  - `templates`
  - `apps/demo`
