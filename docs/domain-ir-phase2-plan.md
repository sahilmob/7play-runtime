# Langium-First Frontend Plan

## Goal

Replace the current TypeBox/schema-shaped frontend AST with a Langium frontend AST, while introducing only the minimum domain IR needed to keep the compiler and validator architecture sane.

The new intended stack is:

```txt
Langium AST
  -> lowerToDomainIr()
  -> normalize(...)
  -> compile(...)
```

Current TypeBox/schema input is no longer the long-term frontend plan. It becomes:

- a temporary compatibility path
- a temporary source for existing tests during migration

## Key Decision

Do not spend a long Phase 2 building a large domain IR before starting Langium.

Instead:

1. define a minimal domain IR target
2. start Langium immediately
3. migrate compiler/core tests feature-by-feature as the grammar evolves

This keeps momentum on the actual language and avoids over-investing in the current TypeBox frontend.

## Target Architecture

### Frontend AST

Langium AST replaces the current schema-shaped input layer.

That means the project will eventually have:

- Langium grammar
- Langium-generated frontend AST
- lowering from Langium AST to domain IR

### Domain IR

Still needed, but smaller and more focused than the previous long-form plan.

The domain IR should represent semantic meaning, not syntax.

The IR should be:

- pleasant to author and transform in TypeScript
- runtime-validatable in browser and Node
- separate from capability/reflection metadata

Recommended modeling split:

- TypeScript types/interfaces as the authoring surface
- ArkType as the runtime validation layer for IR mutations
- registry metadata for capability/reflection rules
- semantic validation in `@7play/core`

Initial node families:

- `GameNode`
- `EntityNode`
- `ComponentNode`
- `EventNode`
- `StatementNode`
- `ExpressionNode`
- `BindingReferenceNode`

These are the semantic targets of Langium lowering.

### IR Validation

The drag-and-drop builder is expected to work directly with IR, so runtime validation is justified.

Recommended role for ArkType:

- validate IR shape after builder mutations
- validate IR shape after Langium lowering
- validate IR shape at import/migration boundaries

ArkType should not be the sole source of:

- capability compatibility
- reflection metadata
- normalization rules
- semantic program meaning

Those remain separate concerns.

### Normalized/Core IR

Still optional as a separate layer.

For now, normalization can continue to operate as the “core lowered form” of statements/events if that is simpler.

## Why This Direction

Benefits:

- grammar pressure clarifies the real language faster
- syntax decisions can be evaluated on real examples earlier
- tests can evolve around the future frontend, not the temporary one
- avoids spending too much time refining a TypeBox frontend that will be replaced anyway

Risks:

- Langium and lowering can become tangled if there is no clear semantic target
- current schema oddities can accidentally leak into the language

Mitigation:

- keep the IR minimal but explicit
- treat Langium AST and domain IR as separate layers even if the mapping is close

## Minimal IR for Langium Start

Keep this intentionally small.

### Root

- `GameNode`
  - `kind: "Game"`
  - `gameOptions`
  - `sprites`
  - `sounds`
  - `bitmapFonts`
  - `root`

### Entity

- `EntityNode`
  - `kind: "Entity"`
  - `id`
  - `name`
  - `components`
  - `systems`
  - `events`
  - `children`

### Event

- `EventNode`
  - `kind: "Event"`
  - `id`
  - `type`
  - event fields like `key`
  - `callbacks`

### Statements

Start with existing execution semantics:

- `DebugLogStatementNode`
- `KaboomStatementNode`
- `MoveStatementNode`
- `RotateStatementNode`
- `SetStatementNode`
- `LetStatementNode`
- `IfStatementNode`
- `CallStatementNode`
- `SoundControllerStatementNode`
- `PlaySoundOnceStatementNode`
- `DrawRectStatementNode`

### Expressions

- `BooleanExpressionNode`
- `ScalarExpressionNode`
- `StringExpressionNode`
- `Vec2ExpressionNode`
- `ValueExpressionNode`

### References

- `BindingReferenceNode`
  - entity binding
  - event binding
  - sound controller binding
  - local binding

## Migration Strategy

### Step 1 — Define Minimal Domain IR

Put pure IR contracts in `@7play/types`.

Recommendation:

```txt
packages/types/src/ir/
```

Keep it minimal and domain-shaped.

At this stage:

- define TS-first IR node types
- add ArkType validators for the same IR node families
- keep runtime validation focused on structural integrity

### Step 2 — Start Langium Immediately

Add `@7play/language` as the new frontend package.

First grammar slice should be narrow:

- game/root
- entities
- basic components
- events
- a few statements
- basic expressions

Do not try to cover the full DSL at once.

### Step 3 — Lower Langium AST to Domain IR

Add:

```ts
lowerToDomainIr(langiumAst): GameNode
```

in `@7play/language` or `@7play/core`, depending on how much semantic dependency the lowering needs.

Preferred split:

- syntax/frontend concerns in `@7play/language`
- semantic helpers in `@7play/core`

Structural validation flow after lowering:

```txt
Langium AST
  -> lowerToDomainIr()
  -> ArkType IR validation
  -> semantic validation
  -> normalize
  -> compile
```

### Step 4 — Start Migrating Tests

Do not rewrite all tests at once.

Migrate by feature area:

1. parser/frontend tests
   - Langium source -> frontend AST

2. lowering tests
   - Langium AST -> domain IR
   - Langium AST -> domain IR -> ArkType validation

3. semantic/codegen tests
   - keep the same semantic assertions
   - change their input source over time to:
     - Langium source
     - or lowered domain IR

The tests written for:

- binding refs
- locals
- set compatibility
- call validation
- sound validation
- entity capabilities
- expression families
- compile smoke tests

should mostly survive conceptually, even if their input path changes.

### Step 5 — Keep TypeBox Frontend Only as Compatibility

Do not keep growing the TypeBox frontend indefinitely.

Short-term role:

- existing compatibility input path
- regression baseline

Long-term role:

- optional import/compat support only, if still useful

### Step 6 — Expand Grammar and Lowering Together

Grow the language feature-by-feature:

- locals
- calls
- sound
- normalized high-level APIs
- layout/composition APIs later

Each feature should add:

- Langium grammar coverage
- lowering logic
- IR runtime validation coverage
- migrated semantic/codegen tests

## Recommended First Langium Subset

Use the existing strongest semantic areas first:

1. entities
2. components
3. events
4. `let`
5. `set`
6. `if`
7. `call`
8. basic expressions

Why:

- these already have solid test coverage
- they form a useful core language
- later high-level APIs can lower into them

## Package Roles

### `@7play/language`

Owns:

- Langium grammar
- frontend AST/services
- parsing tests
- frontend-to-domain lowering

### `@7play/types`

Owns:

- domain IR contracts
- ArkType IR schemas/validators if they are kept close to the contracts

### `@7play/core`

Owns:

- semantic validation
- normalization
- domain analysis
- capability rules
- compatibility checks

### Registry Metadata

Reflection and capability modeling should not be inferred only from ArkType validators.

Keep a separate registry/metadata layer for:

- which systems work with which entities/components
- which components expose which capabilities
- UI control hints
- normalization/codegen hooks

This can arrive incrementally, but the plan should assume:

- ArkType validates shape
- registry describes compatibility and reflection
- core validates semantics

### `@7play/compiler`

Owns:

- codegen
- compile flow

## Acceptance Criteria for This New Phase 2 Direction

This direction is working when:

- minimal domain IR exists
- Langium grammar exists for a narrow subset
- Langium AST lowers into domain IR
- at least one existing semantic test area is migrated to the new frontend path
- compiler/core can still reuse the semantic/codegen layers

## Immediate Next Tasks

1. create minimal domain IR contracts in `@7play/types`
2. scaffold Langium package properly in `@7play/language`
3. define the first grammar subset
4. add lowering from Langium AST to domain IR
5. migrate one test slice end-to-end
   - recommended first slice:
     - entities
     - components
     - `let`
     - `set`
     - `if`
