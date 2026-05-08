# Multi-Phase Roadmap: From Current DSL to a Toolable Playable-Ad Language

## Summary

Use the next phases to stabilize the current compiler stack, introduce a minimal domain IR, and start a Langium frontend early enough that grammar evolution can guide the migration instead of trailing it by several phases.

The key design decisions are:

- Canonical semantic IR stays a domain AST / domain model, not JS AST and not raw parser AST.
- Langium replaces the current TypeBox/schema-shaped frontend AST over time.
- Langium is the primary target tooling model for the new frontend and LSP stack.
- Existing JSON stays supported temporarily as a compatibility path during migration.
- Domain IR should be runtime-validatable because the drag-and-drop builder will work directly against it.
- ArkType is the preferred runtime validation layer for domain IR shape.
- Capability/reflection metadata remains a separate registry concern, not something inferred only from validators.

## Related Plans

- [system-normalization-plan.md](./system-normalization-plan.md)
- [let-scope-plan.md](./let-scope-plan.md)
- [future-cleanups-plan.md](./future-cleanups-plan.md)
- [movement-rotation-plan.md](./movement-rotation-plan.md)
- [audio-template-plan.md](./audio-template-plan.md)
- [domain-ir-phase2-plan.md](./domain-ir-phase2-plan.md)

## Phase 1 — Stabilize the Current Compiler Stack

Goal: make the current JSON/domain compiler safe to evolve.

Work:

- Make tests a first-class requirement for every new compiler/validator feature.
- Expand Vitest coverage around the current architecture:
  - schema validation
  - semantic validation
  - normalization/desugaring
  - compile output
  - regression tests for known bugs
- Add test fixtures for current supported capabilities:
  - entities/components/events/systems
  - audio controllers and one-shot audio
  - local `let`
  - binding refs and value calls
  - normalized high-level systems
- Separate test categories clearly:
  - validation tests
  - normalization tests
  - compile/codegen tests
  - end-to-end template tests
- Keep current JSON compiler behavior unchanged except for bug fixes and testability improvements.

Required outputs:

- A stable test harness around `validateInput`, `normalizeRootEntity`, and `compile`.
- Fixture-driven tests for representative ads/templates.
- Snapshot-style checks only where output stability matters; otherwise prefer semantic assertions over full-string snapshots.

Acceptance criteria:

- New DSL/compiler work is blocked unless covered by focused tests.
- Current high-level systems and audio/template flows are protected by regression tests.

## Phase 2 — Minimal Domain IR and Langium Frontend Start

Goal: introduce only the minimum domain IR needed to start Langium now, then evolve grammar, lowering, and compiler integration together.

Work:

- Introduce a minimal explicit domain AST / IR module that represents:
  - game
  - assets
  - entities
  - components
  - events
  - systems/statements
  - expressions
  - binding refs
- Define TS-first IR node contracts and runtime-validate them with ArkType.
- Start `@7play/language` immediately with a narrow Langium grammar subset.
- Lower Langium AST into the minimal domain IR.
- Treat the current TypeBox/schema frontend as temporary compatibility input, not the long-term authoring model.
- Migrate tests feature-by-feature from schema-shaped input toward:
  - Langium parsing
  - Langium AST -> domain IR lowering
  - domain IR runtime validation
  - existing semantic/codegen assertions

Required outputs:

- Domain AST node families such as:
  - `GameNode`
  - `EntityNode`
  - `ComponentNode`
  - `EventNode`
  - `StatementNode`
  - `ExpressionNode`
- Stable type boundaries between:
  - Langium/frontend decoding
  - domain AST
  - normalized/core AST
  - JS codegen
- A lowering step from Langium AST into the domain AST.
- Runtime IR validation through ArkType at mutation/lowering boundaries.

Acceptance criteria:

- Minimal domain IR exists.
- Langium grammar exists for a narrow subset.
- Langium AST lowers into domain IR.
- Domain IR is runtime-validatable in browser and Node.
- At least one tested feature slice has migrated to the new frontend path.

## Phase 3 — Registry-Driven Reflection and Capability Modeling

Goal: make components/systems/expressions self-describing so UI, agents, validation, and future language tooling all share one metadata source.

Work:

- Introduce a registry model for:
  - components
  - systems
  - expressions
  - assets
  - layout/composition APIs
- For each registry entry, define:
  - public fields/parameters
  - value types
  - UI metadata
  - runtime-exposed properties/methods
  - capability requirements
  - child/composition rules where applicable
  - normalization behavior
  - codegen behavior hook points
- Remove manual one-off reflection logic where possible.
- Move binding-exposure knowledge and “requires component/capability” rules into registry-driven metadata.
- Keep reflection/capability rules separate from ArkType structural validators.

Required outputs:

- A registry shape that supports:
  - field definitions and types
  - runtime binding exposure
  - validation requirements
  - UI/editor hints
  - normalization strategy
- A clear split between:
  - ArkType structural validation
  - registry reflection/capability metadata
  - semantic validation in core
- Capability metadata for high-level APIs, for example:
  - `move()` capability
  - `angle` capability
  - sound-controller capabilities
  - layout/container capabilities
  - alignment/spacing/padding semantics
- Reflection APIs usable by:
  - drag-and-drop UI
  - property inspectors
  - agent tooling
  - future LSP completions/hovers
  - layout editors and composition tooling

Acceptance criteria:

- UI/property reflection does not require per-feature bespoke mapping logic.
- Validator and compiler can consult the same registry metadata.

## Phase 4 — Diagnostic Engine and Tooling Backend Extraction

Goal: build the backend that will later power LSP/IDE diagnostics and agent workflows before adding the language itself.

Work:

- Extract a dedicated diagnostics engine from the current validation layer.
- Standardize diagnostic output shape:
  - severity
  - code
  - message
  - primary span
  - related spans
  - fix hints / notes
- Add source-location support to domain nodes, even if current JSON only uses synthetic spans at first.
- Design symbol/scope tables explicitly:
  - entity ids
  - asset ids
  - event ids
  - sound-controller ids
  - local scopes
- Expose machine-friendly semantic services:
  - scope resolution
  - binding type resolution
  - capability resolution
  - go-to-definition style lookup by node id
- Make diagnostics Rust-like in spirit:
  - precise locations
  - specific actionable messages
  - related context
  - suggested fixes where feasible

Required outputs:

- A diagnostics API independent of the current editor or future frontend details.
- Semantic query APIs for:
  - symbol lookup
  - type/capability lookup
  - binding path resolution
  - node-to-node reference resolution
- Node span support on the domain AST, even before textual syntax exists.

Acceptance criteria:

- Existing validation errors can be emitted through the new diagnostics layer.
- The diagnostics model is rich enough to back both Monaco and a future LSP.

## Phase 5 — Finish Core Language Architecture Cleanups

Goal: resolve the remaining language-architecture debt before introducing a text frontend.

Work:

- Introduce explicit distinction between:
  - declarations
  - statements
  - expressions
- Revisit and simplify current statement/expression overlaps:
  - unify the conceptual call model
  - preserve statement-level ergonomics while making value-returning calls first-class
- Tighten local-scope and block semantics.
- Continue normalizing high-level APIs into the core AST rather than bespoke compiler branches.
- Continue designing high-level APIs to include both:
  - game mechanics
  - layout/composition primitives
- Keep the core system set small and explicit.

Required outputs:

- A clearly defined core normalized statement set.
- A clear expression model with typed value-returning calls.
- No new high-level system should require direct bespoke JS codegen unless explicitly justified.
- Layout/composition APIs should follow the same registry + normalization model as gameplay APIs.

Acceptance criteria:

- Compiler/codegen operates on a small normalized core.
- High-level APIs are added primarily via registry + normalization, not by growing compiler branches.

## Phase 6 — Full Langium Frontend and LSP Expansion

Goal: expand the early Langium frontend into the full language, LSP, and tooling surface.

Work:

- Continue designing and expanding the playable-ad language syntax optimized for:
  - agents
  - deterministic formatting
  - domain clarity
  - structured editing
  - composing full playable ads from first-class mechanics and layout APIs
- Do not use raw JS AST as the canonical model.
- Continue using Langium as the language frontend for:
  - grammar definition
  - typed frontend AST generation
  - scoping/linking
  - validation hooks
  - language server integration
- Add a lowering step:
  - Langium frontend AST -> domain AST
- Build a deterministic printer/formatter for round-tripping where needed.
- Add a real LSP server through Langium, backed by the diagnostics and semantic-query engine:
  - parse errors
  - semantic diagnostics
  - hover/type info
  - go to definition
  - completion
  - document symbols
  - code actions where feasible
- Integrate Monaco and other editors as clients of the same language services where practical.
- Keep Tree-sitter as an optional future complementary tool only if a separate fast syntax layer or broader editor embedding is later needed.

Required outputs:

- Language frontend modules:
  - Langium grammar
  - generated frontend AST/services
  - frontend-AST-to-domain lowering
  - formatter/printer
- LSP server backed by:
  - Langium language services
  - diagnostics engine
  - symbol/scope resolver
  - registry metadata
- A two-way workflow model:
  - text edits -> parse -> lower -> validate -> normalize -> compile
  - UI node selection -> map to domain node id/span -> target source edits precisely

Acceptance criteria:

- A user can edit the textual language and get useful syntax + semantic diagnostics.
- An agent can be pointed at a source span/node id and perform targeted edits.
- The text frontend and visual builder can operate on the same canonical domain AST.

## Public Interfaces and Architectural Decisions

- Transitional compatibility input: current JSON/schema-shaped frontend.
- Long-term semantic model: domain AST, not JS AST.
- Frontend role: Langium AST lowers into the same domain AST.
- Tooling stack choice: Langium + LSP.
- Reflection source: registry metadata, not parser AST structure.
- IR runtime validation source: ArkType.
- Validation source: project-owned semantic engine, even after text syntax exists.
- High-level API evolution: add via registry + normalization over a small core AST.

## Test Plan

- Phase 1:
  - Add regression coverage for all currently supported DSL features and normalized systems.
- Phase 2–5:
  - Add Langium parsing tests, AST-lowering tests, normalization tests, and diagnostics tests at each boundary.
  - Add scope-resolution and capability-resolution tests.
- Phase 6:
  - Add parser tests, lowering tests, formatter round-trip tests, and LSP behavior tests.
  - Add end-to-end tests for:
    - text -> diagnostics
    - text -> normalized AST
    - text -> compiled JS/KAPLAY output
    - UI node -> source span mapping

## Assumptions and Defaults

- JSON remains a temporary compatibility authoring/input path during migration.
- The project will not migrate to raw JS AST as the primary model.
- Langium is the primary language frontend and LSP foundation for the future text frontend.
- LSP is the primary tooling target; Monaco/in-app editor integration should reuse the same backend semantics where practical.
- Tree-sitter is not the primary plan; it is only a possible future complementary tool if a separate syntax layer is later justified.
- The textual language is intentionally domain-specific and KAPLAY-focused, not a JavaScript subset/superset project.
- The long-term language must support composing full playable ads from first-class high-level mechanics and layout/composition APIs.
- Rust-like diagnostics means high-quality parser/semantic diagnostics and fix hints, not Rust-like implementation language or macro semantics.
