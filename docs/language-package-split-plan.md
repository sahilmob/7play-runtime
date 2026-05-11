# Language Package Split Plan

## Goal

Split the language package structure by **real ownership boundaries** that already exist:

- shared core language concerns
- 2D family language concerns

This should happen before `7play-3d` work so the package can scale without mixing:

- core semantics
- 2D-only semantics
- shared service wiring
- family-specific service wiring
- shared tests
- 2D-only tests

The goal is **not** to maximize folder count.
The goal is to make ownership explicit and keep future `7play-3d` work additive instead of tangled.

## Desired Outcome

After the split:

- core services can be created and reasoned about independently
- 2D services compose core plus 2D-specific behavior
- validators are registered only where relevant
- tests clearly target either:
  - shared/core behavior
  - 2D authored behavior
- future 3D work has a clear place to live

## Non-Goals

- rewriting the language architecture again
- changing the authored `.sp2` surface
- moving generated Langium output into many subtrees
- introducing a full IR layer now
- changing backend behavior

## Current Problems

The current package is still mostly organized like one language package with two grammars layered into it.

This causes a few scaling problems:

- service wiring is centralized even when behavior is family-specific
- validators are conceptually mixed
- scope and access logic is heavily 2D-specific but lives in top-level language files
- tests are flat and do not communicate ownership boundaries
- future 3D work would either:
  - duplicate this pattern, or
  - further overload the current top-level folders

## Ownership Model

### Core-owned

These belong to the shared language substrate:

- primitive scalar / boolean / string expression mechanics
- shared statement / expression markers
- shared statement contracts such as:
  - `LetSystem`
  - `SetSystem`
  - `IfSystem` type
  - `CallSystem` type
  - `CallTarget` type
  - `CallArg` type
- shared parser defaults/helpers that are genuinely family-neutral
- shared validation wiring for core-owned AST concepts

### 2D-owned

These belong to the authored 2D family:

- vec2 surface and semantics
- entity/controller capability semantics
- access legality
- member/method completion behavior
- concrete call-target syntax
- concrete call-arg unions
- KAPLAY-oriented runtime/codegen assumptions
- 2D component/system/event DSL surface

### Mixed but compositional

These should be structured as composition points:

- service creation
- validation registration
- scope provider composition
- semantic resolver composition

## Proposed Folder Shape

Proposed source layout:

```txt
packages/language/src/
  core/
    services/
    semantics/
    validation/
  two-d/
    services/
    semantics/
    validation/
  generation/
    backends/
      kaplay/
  generated/
  lib/
  seven-play-core.langium
  seven-play-2d.langium
```

Proposed test layout:

```txt
packages/language/test/
  core/
  two-d/
  generation/
    kaplay/
  test-utils.ts
```

Notes:

- grammar files can stay at top level for now
- generated Langium files can stay where they are
- generation backend code does not need to move immediately unless ownership becomes unclear

## Service Split Plan

### Target

Replace the current single service module mindset with explicit composition:

- `createSevenPlayCoreServices(...)`
- `createSevenPlay2DServices(...)`
- one shared bootstrap function for Langium shared services

### Practical shape

- core module:
  - core-added services
  - core validator registration
  - core service creation
- 2D module:
  - composes core services
  - adds 2D scope provider / validators / semantics

### Why

This allows:

- only relevant validators to be registered per language
- future 3D service composition to mirror 2D cleanly
- tests to instantiate the smallest relevant service set

## Validation Split Plan

### Move to core validation

Only validations that are truly shared:

- core AST shape validation
- shared statement/expression contract validation
- program-level invariants that are family-neutral

### Keep in 2D validation

2D semantics and authored constraints:

- entity capability access validation
- vec2-specific validation
- 2D component/system/event value-kind validation
- sound/controller semantics
- local-scope behavior tied to 2D statement surface

### Registration model

- core registers core checks
- 2D registers core checks plus 2D checks

## Scope / Semantics Split Plan

### Core

Keep only shared semantic helpers:

- shared expression kind contract helpers
- shared call/statement contracts that are family-neutral
- generic reference/access abstractions where they are truly shared

### 2D

Move 2D-specific semantic behavior behind explicit ownership:

- access resolution
- access completions
- entity capability model
- controller capability model
- concrete call-target legality

This is important because current scope provider behavior is already mostly 2D-specific.

## Test Split Plan

### Core tests

Tests for behavior that should hold regardless of family language:

- primitive expression parsing
- shared statement/type contracts
- shared service creation
- shared validator registration

### 2D tests

Tests for `.sp2` authored behavior:

- 2D parsing
- linking
- validation
- access semantics
- vec2 behavior
- statement call surface

### Backend generation tests

Keep separate from the language-family split for now:

- `generation/kaplay/...`

Those are backend tests, not language-family tests.

## Recommended Implementation Phases

### Phase 1: Service Wiring Split

Create:

- core service module
- 2D service module
- shared bootstrap helper

Success criteria:

- existing public creation flow still works
- tests still pass
- no behavior change

### Phase 2: Validation Split

Move validators and registration into:

- core validation registration
- 2D validation registration

Success criteria:

- core services only register core checks
- 2D services register both core and 2D checks
- no validation regressions on `.sp2`

### Phase 3: Scope / Semantics Split

Move:

- access semantics
- scope provider logic
- 2D-specific expression-kind logic

into `two-d/...`

Success criteria:

- top-level language files stop carrying clearly 2D-specific logic
- autocomplete/linking behavior stays unchanged

### Phase 4: Test Split

Reorganize tests into:

- `test/core`
- `test/two-d`
- keep generation backend tests where they are unless a second pass is needed

Success criteria:

- test ownership becomes obvious
- test helpers can construct core-only or 2D services intentionally

### Phase 5: Cleanup and Public Surface Review

Review:

- imports
- file names
- top-level re-exports
- any now-misleading names like `SevenPlayModule`

Success criteria:

- the package reads like a composed multi-language package, not a single-language package with patches

## Risks

### 1. Over-splitting too early

Risk:

- moving tiny helpers into many folders before ownership is stable

Mitigation:

- move by stable ownership only

### 2. Public import churn

Risk:

- breaking tests, compiler package, CLI, extension, or demo imports

Mitigation:

- keep stable public exports during the refactor
- add internal indirection first

### 3. Validator drift

Risk:

- accidentally registering core-only or 2D-only checks in the wrong language

Mitigation:

- split registration explicitly and test both service construction paths

### 4. False “core” moves

Risk:

- moving technically shared-looking logic that is still semantically 2D-specific

Mitigation:

- prefer leaving doubtful logic in `two-d` until 3D proves it is truly shared

## Immediate Next Step

Start with **Phase 1: Service Wiring Split**.

Concretely:

1. extract shared bootstrap from `seven-play-module.ts`
2. introduce explicit core service creation
3. introduce explicit 2D service creation that composes core
4. keep current external creation API working during the transition

That is the highest-leverage first move because it establishes the composition model the rest of the package can follow.

## Current Status

Completed:

- Phase 1: Service Wiring Split
- Phase 2: Validation Split
- Phase 3: Scope / Semantics Split
- Phase 4: Test Split
- Phase 5: Cleanup and Public Surface Review

Current package shape now reflects the split:

- shared bootstrap in `src/services/...`
- explicit core service/validation wiring in `src/core/...`
- explicit 2D scope/semantics/validation wiring in `src/two-d/...`
- tests separated into:
  - `test/core`
  - `test/two-d`
  - `test/generation/kaplay`

Remaining work is no longer part of this split plan.
The next architectural phase can start from this structure directly.
