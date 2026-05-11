# Primitive Core Refactor Plan

## Goal

Refactor the language stack so that:

- `7play-core` becomes a truly primitive shared language
- `7play-2d` builds on top of that primitive core
- later `7play-3d` can do the same without inheriting 2D semantics

The intended end state is:

- core owns primitive values and expression mechanics
- family languages own world-model atoms, capabilities, and backend-shaped semantics
- higher-level playable-ad languages can be built on top without fighting the grammar

## Non-Goals

This refactor is not trying to:

- add new user-facing gameplay features
- change current `.sp2` semantics
- redesign code generation backends in the same pass
- fully implement `7play-3d`

The immediate goal is architectural correctness with no regression on the existing 2D authored language.

## Problem Statement

We want a primitive core that can express:

- numbers
- strings
- booleans
- arithmetic
- comparisons
- boolean logic
- parentheses

But the current 2D grammar ties expression rules directly to 2D-specific atoms such as:

- entity member access
- sound controller access
- builtins like `width`, `height`, `dt`
- vec2-shaped values

So today, `ScalarExpr` is not just primitive math. It also encodes part of the 2D runtime model.

That is why the naive “move expressions to core” attempt caused regressions:

- ambiguous parses such as `root.pos root.width`
- keyword/member token issues like `speed`, `time`, `angle`, `pos`
- root/entity/controller capability logic leaking into core

## Design Principle

The split should follow this rule:

- core owns expression mechanics
- family languages own expression atoms

There is also a second rule for the long-term architecture:

- the authored DSL surface does not need to match the internal semantic model one-to-one

That means we can preserve explicit authored forms like:

- `entity { ... }`
- `components [ ... ]`
- `systems [ ... ]`
- `events [ ... ]`
- `sprite hero`
- `moveBy ...`
- `keyPress space { ... }`

while still moving toward a more principled internal model of:

- expressions
- statements
- declarations
- generic refs / access / calls

The surface syntax stays DSL-first.
The semantic model underneath becomes more uniform.

More concretely:

- core should know how to combine values
- core should not know what runtime-backed values exist

## Surface vs Semantic Model

This refactor should preserve a strong distinction between:

1. authored DSL surface
2. normalized internal semantic model

### Authored DSL Surface

These remain explicit language constructs in `7play-2d` / `7play-3d`:

- top-level sections
  - `entity`
  - `config`
  - `sprites`
  - `sounds`
- entity substructure
  - `children`
  - `components`
  - `systems`
  - `events`
- family-language declarations
  - components
  - systems
  - events

Examples:

- `sprite hero`
- `rect 20 10`
- `moveBy vec2(1, 2)`
- `keyPress space { ... }`
- `soundController ...`

These should remain explicit DSL surface for ergonomics and builder/UI alignment.

### Normalized Internal Semantic Model

Under that explicit surface, the language should gradually move toward a more uniform model of:

- expression-capable values
- statement-only effects
- declarations/bindings
- generic refs / property access / call access

Examples:

- `rotateBy root.pos.x`
  - explicit DSL system form
  - consumes a scalar expression
- `drawRect vec2(0, 0) width height`
  - explicit DSL system form
  - consumes one vec2 expression and two scalar expressions
- `controller music.time()`
  - generic value-producing reference/call underneath
- `entity root.destroy()`
  - still explicit DSL statement surface
  - semantically statement-only

So the plan is **not**:

- flatten everything into one generic expression language

The plan **is**:

- keep the surface DSL explicit
- make the value/reference semantics underneath more generic and principled

This distinction is important because it lets us:

- preserve ergonomics
- preserve builder-friendly categories
- simplify semantic resolution
- avoid keeping too much runtime vocabulary in the grammar

## Working Rules

These rules should apply throughout the refactor:

1. the current `.sp2` language stays green at every checkpoint
2. no live grammar move lands unless tests stay green
3. spike work stays disconnected from the authored path until its shape is proven
4. anything that encodes runtime capabilities stays out of core
5. anything that only describes primitive values and operators is a core candidate

## Target Language Shape

### Core

`7play-core` owns:

- primitive literal nodes
  - number
  - string
  - boolean
- arithmetic operator precedence
  - `+ - * /`
- comparison operators
  - `== != > >= < <=`
- boolean operators
  - `! && ||`
- parentheses
- string composition forms
  - `concat`
  - `fixed`
  - expression `if`
- generic access and call shape
  - property access
  - call access

Core should not own:

- `Vec2Expr`
- entity capability vocab like `pos`, `dir`, `velocity`, `angle`
- controller member vocab like `paused`, `time`, `volume`
- builtins unless we are sure they survive identically across families

### 2D

`7play-2d` owns:

- vec2 values and vec2-shaped access
- entity scalar and vec2 access atoms
- controller access atoms
- builtin scalar atoms if they are currently runtime-family-specific
- all 2D components, events, systems, and assets

That means `7play-2d` should supply the atoms that core expressions operate over.

## Ownership Matrix

This is the concrete target ownership model.

| Area                          | Example nodes / concepts                                       | Target owner       | Reason                                                     |
| ----------------------------- | -------------------------------------------------------------- | ------------------ | ---------------------------------------------------------- | ------------ | ------------------------- |
| Primitive literals            | `NumberLiteralExpr`, `StringLiteralExpr`, `BooleanLiteralExpr` | `7play-core`       | Backend-independent primitive values                       |
| Arithmetic mechanics          | add/sub/mul/div precedence                                     | `7play-core`       | Pure expression structure                                  |
| Comparison mechanics          | `== != > >= < <=`                                              | `7play-core`       | Pure expression structure                                  |
| Boolean mechanics             | `! &&                                                          |                    | `                                                          | `7play-core` | Pure expression structure |
| String composition mechanics  | `concat`, `fixed`, expression `if`                             | `7play-core`       | Primitive composition, not world semantics                 |
| Generic access path shape     | property/call segments only                                    | `7play-core`       | Shareable syntax shape if vocabulary stays out             |
| 2D vectors                    | `Vec2Expr`, `Vec2LiteralExpr`                                  | `7play-2d`         | 2D family concept                                          |
| Entity capability access      | `EntityScalarAccessExpr`, `EntityVec2AccessExpr`               | `7play-2d`         | Encodes the 2D runtime model                               |
| Controller access             | `ControllerAccessExpr`                                         | `7play-2d`         | Current controller semantics are family-specific           |
| Entity member vocabulary      | `pos`, `dir`, `velocity`, `angle`, `x`, `y`                    | `7play-2d`         | Capability vocabulary, not primitive language              |
| Controller member vocabulary  | `paused`, `time`, `duration`, `volume`, `speed`                | `7play-2d`         | Runtime vocabulary, not primitive language                 |
| Builtin runtime values        | `width`, `height`, `dt`                                        | `7play-2d` for now | Only move if 3D proves the same contract                   |
| Local refs                    | `local foo` refs                                               | `7play-2d` for now | Likely shareable later, but not needed for the first split |
| Components / systems / events | `sprite`, `drawText`, `moveBy`, `keyPress`                     | `7play-2d`         | Authored 2D world surface                                  |

## Current Status

The refactor is currently at a good expression-level checkpoint.

Already completed in production:

- primitive literals are core-owned
- scalar parsing is core-owned
- boolean parsing is core-owned
- string parsing and string helpers are core-owned
- parser/compiler/demo are aligned with the split
- noisy Langium "declared but never referenced" warnings were removed by:
  - deleting genuinely dead 2D rules
  - making the core technical entry reference the shared expression surface

Still intentionally 2D-owned:

- `Vec2Expr`
- `Vec2LiteralExpr`
- entity scalar/vec2 capability access
- controller access vocabulary and assignment/call surface
- builtin runtime values like `width`, `height`, `dt`
- local refs
- all 2D components, events, systems, and assets

This is the intended boundary for now.

## First Useful End State

The first successful end state is not “maximum code sharing”.

It is:

- core owns a genuinely primitive expression layer
- 2D reuses that layer without redefining its mechanics
- 2D still owns all world-model atoms
- current `.sp2` behavior stays unchanged
- 3D has a viable path to plug in its own atoms later

## Important Constraint

Langium does not provide the kind of rule overriding we would ideally want.

So the correct solution is not:

- define `ScalarExpr` in core
- override `ScalarPrimaryExpr` in 2D

Instead, the grammar must be designed from scratch around explicit extension points.

## Refactor Strategy

We should move in phases and keep the repo green after each one.

## Phase 0: Freeze the Current Green Checkpoint

Goal:

- keep the current `.sp2` pipeline working before larger changes

Required checks:

- `pnpm --filter @7play/language test`
- `pnpm --filter @7play/compiler test`
- `pnpm --filter @7play/demo build`

Exit criteria:

- all checks green
- no current grammar drift

Status:

- complete

## Phase 1: Define the New Primitive Core Model

Goal:

- explicitly model what core is allowed to know

Work:

1. document the primitive core AST model
2. list which nodes are truly primitive
3. list which nodes are family-specific atoms
4. decide whether builtins are primitive or family-specific
5. decide whether generic access/call shape belongs in core

Expected output:

- a stable node ownership table
- a spike scope that can be proven without touching the live parser path

### Proposed Ownership Table

Core-owned:

- `NumberLiteralExpr`
- `StringLiteralExpr`
- `BooleanLiteralExpr`
- arithmetic binary expr nodes
- comparison expr nodes
- boolean unary/binary expr nodes
- `ConcatStringExpr`
- `FixedStringExpr`
- `ConditionalStringExpr`
- generic access segment types
  - `PropertyAccess`
  - `CallAccess`

2D-owned:

- `Vec2Expr`
- `Vec2LiteralExpr`
- `BuiltinScalarRefExpr` if tied to the current 2D runtime
- `LocalScalarRefExpr` if locals remain family-bound
- `EntityScalarAccessExpr`
- `EntityVec2AccessExpr`
- `ControllerAccessExpr`
- entity/controller member vocab

Open decision:

- whether `LocalScalarRefExpr` belongs in core or family layers
- whether builtins like `dt`, `width`, `height` belong in core or 2D

Recommendation for now:

- keep both locals and builtins in 2D until `7play-3d` pressure makes the common surface obvious

Exit criteria:

- ownership boundaries are explicit
- the first spike scope is intentionally narrow
- no grammar changes are required yet

Status:

- complete

## Phase 2: Introduce Explicit Atom Extension Points

Goal:

- restructure the grammar so core expression mechanics can be reused safely

This is the critical phase.

### Desired structure

Core should define operator scaffolding against abstract atom hooks, not against 2D atoms directly.

Conceptually:

```txt
ScalarExpr
  -> ScalarAddExpr
  -> ScalarMulExpr
  -> ScalarAtomExpr

BooleanExpr
  -> BooleanOrExpr
  -> BooleanAndExpr
  -> BooleanUnaryExpr
  -> BooleanAtomExpr

StringExpr
  -> String composition forms and literals
```

But because Langium does not do true rule override well, the practical implementation may need:

- core-owned helper rule families
- 2D-owned concrete wrapper rules that plug family atoms into the operator scaffolding

### Phase 2 must start as a disconnected spike

Do not begin by rewriting the live `seven-play-core.langium` and `seven-play-2d.langium` authored path.

Instead:

1. add an isolated spike artifact
2. prove the layering shape
3. check ambiguity risk against the live grammar
4. only then migrate the production grammar

The spike should not affect:

- parser defaults
- generator wiring
- validators
- demo behavior
- CLI / extension behavior

### Concrete implementation options

#### Option A: Core helper rule families + 2D concrete wrappers

Example direction:

- core defines:
  - `CoreScalarAtom`
  - `CoreBooleanAtom`
  - `CoreStringPrimary`
  - shared literal/operator fragments
- 2D defines:
  - `ScalarAtom2D`
  - `BooleanAtom2D`
  - concrete `ScalarExpr` / `BooleanExpr` wired to 2D atoms but structurally built from core pieces

Pros:

- realistic in Langium
- keeps semantics explicit

Cons:

- some duplicated wrapper rules
- requires careful naming so production migration can happen incrementally

#### Option B: Generic access/call as primitive core atoms

Core would allow generic:

- identifier refs
- member access
- call access

Then 2D validates their meaning.

Pros:

- more elegant long-term
- better for future 3D/DSL growth

Cons:

- significantly larger semantic/type resolver redesign
- higher migration risk

Recommendation:

- start with Option A
- consider Option B later if we decide to redesign the full expression/type system

### First spike scope

The first spike should cover only:

- number literals
- scalar arithmetic precedence
- parentheses
- boolean literals
- boolean operator precedence
- string literals

The first spike should explicitly exclude:

- `Vec2Expr`
- local refs
- builtins
- entity access
- controller access
- `concat`
- `fixed`
- expression `if`
- any systems, components, or events

The point of the spike is not feature parity.
It is to prove that:

- a primitive core expression stack can exist
- 2D can add atoms above it
- Langium can parse that shape without override tricks

Exit criteria:

- isolated spike artifact exists
- spike grammar parses primitive examples cleanly
- the reuse boundary is proven
- no production behavior changed yet

Status:

- complete

## Phase 3: Move String / Scalar / Boolean Mechanics Into Core

Goal:

- share the primitive mechanics safely while keeping 2D atoms local

Work:

1. move literal and operator rules into core
2. keep 2D atom rules in `seven-play-2d`
3. wire 2D concrete expression rules to reuse the shared scaffolding
4. regenerate AST and align helper typings

Recommended order:

1. scalar arithmetic scaffolding
2. boolean scaffolding
3. string literal handling
4. string helpers like `concat`, `fixed`, expression `if`

Explicit-return spike takeaway:

- imported core rule names cannot be reused in family grammars
- imported core declared types can still be reused
- the migration pattern is: family-specific rule names returning shared core types
- this is the likely path for production scalar/boolean operator migration away from `infer`

Generic-core spike takeaway:

- full core-owned scalar parsing is possible
- but only if scalar atoms are generic enough to live in core too
- that means family languages stop extending scalar grammar with backend-shaped atoms
- instead, family languages interpret generic references/access semantically

Implication:

- if we want fully core-owned scalar implementation without major semantic redesign, the answer is probably no
- if we are willing to redesign the atom model around generic refs/access, the answer is yes

Important constraint:

- do not move vec2-specific rules in this phase
- do not move entity/controller member vocab in this phase

Exit criteria:

- no grammar ambiguity regressions
- existing language tests remain green

Status:

- complete for the intended first boundary
- scalar, boolean, and string mechanics are now core-owned
- `Vec2Expr` and the 2D capability/access model intentionally remain in `7play-2d`

## Phase 4: Normalize the Semantic Layer Around Family Atoms

Goal:

- make validator/codegen logic match the new ownership boundaries

Work:

1. update semantic helper signatures to operate on the new concrete atom nodes
2. remove any temporary type casts introduced during split work
3. make access and call resolvers explicitly family-owned where appropriate
4. keep core semantics limited to primitive expression concerns

Examples:

- entity access resolution stays in 2D
- controller access resolution stays in 2D
- primitive expression precedence stays shared

Exit criteria:

- no split-induced casts in hot semantic paths
- build and tests green

Status:

- mostly complete for the current boundary
- semantic/codegen paths were updated for the moved scalar/boolean/string AST
- keep this phase open only for follow-up cleanup if future refactors expose leftover bridge patterns

## Phase 4.5: Simplify Access Syntax Ownership

Goal:

- stop encoding result-kind semantics in grammar access segment names
- keep access syntax generic
- move access meaning into the 2D semantic layer

Problem:

The current grammar still has specialized access segment rules such as:

- `ScalarEntityPropertyAccessSegment`
- `ScalarEntityVectorPropertyAccessSegment`
- `ControllerScalarPropertyAccessSegment`
- `ControllerBooleanPropertyAccessSegment`

These are not really different syntactic constructs.
Syntactically, they are all normal:

- property access: `.member`
- call access: `.method()`

So this is still grammar-level type encoding, not a clean separation of syntax from semantics.

Target:

- core keeps only shared access segment shapes
  - `PropertyAccess`
  - `CallAccess`
- `7play-2d` decides:
  - whether a member is valid for a receiver
  - whether it is a property or a call
  - what kind it resolves to
    - scalar
    - boolean
    - vec2
  - whether it is assignable

### Migration order

1. collapse specialized segment syntax first
   - keep receivers as they are
   - replace result-kind-specific segment rules with generic property/call segment use where possible
2. collapse member vocab splits where possible
   - stop splitting grammar rules solely by result kind
   - keep member vocab family-owned, but less type-shaped
3. centralize access resolution
   - one semantic resolver should answer:
     - valid or invalid
     - result kind
     - assignable or not
4. simplify expression/access node families
   - reduce scalar/boolean/vec2-specific access expr variants where the AST can safely converge
5. update generator and validation consumers
   - consume resolved access meaning rather than grammar-specialized segment names

### Constraints

- do not move vec2 or capability vocabulary into core
- do not weaken validation
- keep `.sp2` behavior unchanged during the migration

### Exit criteria

- grammar distinguishes only normal property vs call syntax
- 2D semantics own access meaning
- validator/codegen no longer depend on type-shaped segment rule names
- tests remain green

### Current checkpoint

Completed so far:

- controller access grammar now uses normal property/call syntax
- entity access rule names no longer encode scalar-vs-vec2 in the segment names
- dead controller access scaffolding was removed from the AST and consumers

This phase is now at a reasonable stopping point.

What still remains specialized is not just syntax noise anymore. The remaining split is tied to the current atom model itself:

- `BareScalarRefExpr`
- `ControllerScalarRefExpr`
- `ControllerBooleanRefExpr`
- `EntityVec2AccessExpr`
- member vocab rules like:
  - `ControllerCallMember`
  - `ControllerPropertyMember`
  - `EntityAxisMember`
  - `EntityPropertyMember`
  - `EntityVectorPropertyMember`

At this point, further cleanup wants a bigger redesign, not another small rename pass.

## Phase 4.75: Generic Refs / Access / Calls Redesign

Goal:

- replace grammar-owned runtime vocabulary with generic reference/access/call atoms
- move symbol/member/call meaning into semantic resolution
- align the language around a clearer expression-vs-statement model

This is the next major architectural step after Phase 4.5.

### Problem

Even after access syntax cleanup, the grammar still knows too much about runtime structure through rules like:

- `ControllerCallMember`
- `ControllerPropertyMember`
- `EntityAxisMember`
- `EntityPropertyMember`
- `EntityVectorPropertyMember`

That means:

- the grammar still encodes object-model vocabulary
- the grammar still encodes part of the type system
- `7play-core` is not yet the only owner of expression mechanics
- `7play-3d` would still have to mirror this pattern unless we fix it now

### Design direction

The target is:

- generic refs/access/calls are expression atoms
- effectful operations are statements
- semantics decide:
  - what exists
  - what is callable
  - what type a chain resolves to
  - whether an access is assignable
  - whether a call is expression-capable or statement-only

Important boundary:

This redesign does **not** mean collapsing the authored DSL surface into a generic expression language.

The following should remain explicit family-language surface in `7play-2d` / `7play-3d`:

- component unions
- system unions
- event unions
- entity/top-level authored structure

Examples of things that should stay explicit DSL forms:

- `sprite ...`
- `rect ...`
- `text ...`
- `moveBy ...`
- `drawText ...`
- `keyPress ...`
- `soundController ...`

What should become generic is only the value/reference layer used _inside_ those DSL forms.

Examples:

- refs
- property access
- value-returning calls
- expression composition

### Target grammar shape

Core should eventually support a generic expression atom surface like:

- identifier reference
- member access
- call expression

Conceptually:

```txt
PrimaryExpr
  -> literal
  -> reference
  -> '(' Expr ')'

ReferenceExpr
  -> identifier
  -> ReferenceExpr '.' identifier
  -> ReferenceExpr '.' identifier '(' args? ')'
```

In practice, the exact Langium shape may be less recursive and more list-based, but the point is:

- property access should just be `.name`
- call access should just be `.name(...)`
- member names should stop being grammar unions when possible

### Semantic ownership

The semantic layer should become responsible for:

1. symbol resolution
   - local
   - builtin
   - entity
   - controller
   - future 3D/runtime symbols

2. member resolution
   - valid members for a given receiver
   - property vs call validity
   - chaining validity

3. type resolution
   - scalar
   - boolean
   - string
   - vec2
   - later vec3
   - void / effect-only

4. assignability
   - can appear on the left side of `set`

5. statement-vs-expression legality
   - can appear inside expressions
   - can only appear as a statement

### Statement vs expression model

This redesign should explicitly separate:

#### Expressions

Expressions produce values and can nest inside larger expressions.

Examples:

- literals
- refs
- property access
- value-returning calls
- string composition
- comparisons
- boolean logic
- future constructors like vectors

These expressions are the values that explicit DSL constructs consume.

Example:

- `pos <expr>`
- `text <expr>`
- `set local count <expr>`

#### Statements

Statements perform effects and do not produce values.

Examples:

- `set ...`
- `moveBy ...`
- `moveTo ...`
- `rotateBy ...`
- `playSoundOnce ...`
- `pauseSound ...`
- `resumeSound ...`
- `toggleSound ...`

These statements should still live inside explicit `System` / `Event` DSL unions rather than becoming generic top-level statements everywhere.

#### Open classification work

During this redesign we need an explicit table that classifies current DSL operations into:

- expression-only
- statement-only
- possibly both

Examples to decide:

- should `controller music.time()` be a generic call expression
- should `entity player.destroy()` stay statement-only
- should future constructors like `vec2(...)` be expressions

### Recommended migration order

1. document the current operation classification
   - expression vs statement
   - value kind when expression-capable

2. introduce a generic reference/call spike
   - disconnected from production grammar
   - includes:
     - identifier refs
     - property access
     - call access
     - semantic type sketches

3. define a semantic resolution contract
   - `resolveReference(...)`
   - `resolveAccessChain(...)`
   - `resolveExprType(...)`
   - `isAssignable(...)`
   - `isStatementOnlyCall(...)`

4. migrate one narrow production path first
   - likely controller value access/calls
   - because it has a small surface and clear property-vs-call rules

5. migrate entity value access next
   - property chains
   - axis access
   - capability checks

6. only then consider collapsing the remaining specialized access expr node families

### Constraints

- do not regress `.sp2`
- do not weaken capability validation
- do not move vec2 out of `7play-2d`
- do not mix this redesign with 3D feature work in the same pass
- do not collapse component/system/event/entity DSL unions into generic expression syntax

### Exit criteria

- runtime vocabulary is no longer encoded as many grammar unions
- refs/access/calls are primarily generic syntax
- semantic resolution is the single source of truth for type/member/call legality
- statement-vs-expression classification is explicit and enforced
- `7play-3d` can reuse the same reference/access/call model without inheriting 2D vocabulary

## Phase 5: Introduce a Stable 3D-Ready Contract

Goal:

- make sure the refactor actually enables `7play-3d`

Work:

1. define what a 3D family language would need as atoms
2. verify that core no longer assumes 2D capabilities
3. identify vec3/camera/light/model-specific atoms that 3D would add
4. validate that no core rule assumes `vec2`, `x/y`, `pos`, `velocity`, or current controller semantics

Exit criteria:

- it is possible to sketch `7play-3d` without fighting core

## Phase 6: Tooling and IDE Alignment

Goal:

- keep parser, compiler, demo, and editor integrations aligned with the new layered grammar

Work:

1. keep `.sp2` on `seven-play-2d`
2. ensure parser helpers default to `SevenPlay2D`
3. keep CLI/extension/demo aligned to the current authored language
4. update syntax grammars/textmate outputs if core-owned expression rules change token ownership

Exit criteria:

- language package green
- compiler tests green
- demo build green
- extension/CLI build green

Status:

- parser/compiler/demo are green
- extension/CLI alignment for the language split was already restored earlier
- treat this phase as complete for the current primitive-core work

## Phase 7: Prepare for Higher-Level Playable-Ad Languages

Goal:

- ensure the refactor supports the future builder and higher-level authoring layer

Work:

1. identify which future constructs should live above `7play-2d`
2. ensure those constructs lower into family-language atoms, not directly into backend codegen
3. keep UI metadata aligned with core-vs-family ownership

Examples:

- `arrowKeysMovement` may remain 2D-family for now
- later playable-ad-specific mechanics should lower into lower-level 2D/3D systems

Exit criteria:

- the language stack supports:
  - primitive core
  - dimensional family language
  - higher-level playable-ad language

## Sequencing Recommendation

Recommended order:

1. Phase 0
2. Phase 1
3. Phase 2
4. Phase 3
5. Phase 4
6. Phase 4.5
7. Phase 4.75
8. Phase 6
9. Phase 5
10. Phase 7

Reason:

- expression refactoring is the blocker
- access syntax cleanup should happen before the 3D contract so the family boundary is cleaner
- generic refs/access/calls should be designed before the 3D contract so 3D can adopt the cleaner model directly
- tooling alignment should happen immediately after expression stabilization
- 3D-readiness validation comes after the core/2D contract is stable

## Risks

### 1. Grammar ambiguity

Risk:

- shared expression scaffolding can make formerly unambiguous 2D forms ambiguous

Examples:

- vec2 literal pairs
- member-access chains
- keyword-like member names

Mitigation:

- move in small steps
- keep vec2 and access-heavy atoms in 2D
- run parser and generation tests after every grammar move

### 2. Semantic leakage back into core

Risk:

- primitive shared rules accidentally re-import 2D assumptions

Mitigation:

- use the ownership table strictly
- reject any core rule that encodes `pos`, `velocity`, `angle`, `time`, etc.

### 3. Langium reuse limits

Risk:

- the ideal factoring may not map cleanly to imported grammars

Mitigation:

- prioritize a clean architecture over perfect DRY grammar
- allow some wrapper duplication if it buys correctness

### 4. Touching production grammar too early

Risk:

- the first implementation attempt could blur spike failures with real product regressions

Mitigation:

- keep the spike disconnected until the shape is proven
- only migrate the live grammar after the spike is reviewed

## Success Criteria

This refactor is successful when:

1. `7play-core` can be described honestly as a primitive language substrate
2. `7play-2d` owns 2D atoms and capability vocabulary
3. existing `.sp2` behavior does not regress
4. the parser/compiler/demo/extension remain aligned
5. a future `7play-3d` can be built without inheriting 2D semantics from core

## Immediate Next Step

The next meaningful work is the generic refs/access/calls redesign.

Recent follow-up under this phase:

- statement-side call method names should also become generic at the grammar level
- receiver-specific call legality should move into semantic resolution and semantic scoping
- autocomplete for explicit statement call forms should come from dynamic semantic scopes, not hardcoded grammar unions

The next practical step should be:

1. write an explicit classification table for current DSL operations:
   - expression-only
   - statement-only
   - maybe both
2. create a disconnected spike for generic refs/access/calls
3. define the semantic resolver contract for that spike
4. only then start a narrow production migration

Recommended immediate output:

- a small classification doc or section that lists:
  - current value-producing operations
- current effectful operations
- ambiguous cases that need a language decision

That is now the highest-value next architectural step.

### Minimum shared boundary

The smallest useful internal boundary is now:

- core marker `Expression`
- core marker `Statement`
- core `System extends Statement`
- core shared containers now store statements rather than systems directly:
  - `Entity.systems: Statement[]`
  - `Event.callbacks: Statement[]`
  - `IfSystem.thenBranch: Statement[]`
  - `IfSystem.elseBranch: Statement[]`
- core value families extend `Expression`
  - `ScalarExpr`
  - `BooleanExpr`
  - `StringExpr`
  - `Vec2Expr`
- core `CallArg extends Expression`

This is intentionally not a full normalization IR yet.

It exists to:

- make the internal layering explicit
- give `if` and `call` a shared semantic target
- keep the authored DSL surface unchanged while the internal model becomes more uniform

## Shared Systems Follow-Up

After the refs/access/calls work, shared systems can start moving into core through a composed subset rule:

- core owns a concrete `SystemCore` subset
- `7play-2d` includes `SystemCore` inside its full `System` union

Validated immediate candidates:

- `LetSystem`
- `SetSystem`
- `IfSystem` type ownership
- `CallSystem` type ownership

Still blocked as fully core-owned concrete parser rules for now:

- `IfSystem`
  - its branches recurse into the full `System` union, so the concrete parser rule still lives in `7play-2d`
- `CallSystem`
  - its concrete parser rule still depends on 2D-owned `CallArg`, including vec2 arguments

Why these two are still blocked:

- this is no longer just a grammar-ownership problem
- it is the point where the internal statement/expression model becomes necessary
- `IfSystem` really wants to recurse over shared `Statement[]`, not over the authored `System` union directly
- `CallSystem` really wants to accept shared expression arguments, with family languages contributing additional expression kinds such as `Vec2Expr`
- the authored DSL surface can stay explicit (`moveBy`, `drawRect`, `soundController`, etc.), but the internal semantic model needs shared statement/expression abstractions if `if` and `call` are to become fully core-owned concrete rules

Current split:

- core owns a concrete `SystemCore` subset for:
  - `LetSystem`
  - `SetSystem`
- core owns shared type/interface contracts for:
  - `IfSystem`
  - `CallSystem`
  - `CallTarget`
  - `EntityCallTarget`
  - `EventCallTarget`
  - `SoundControllerCallTarget`
  - `CallArg`
- `7play-2d` still owns the concrete parser rules for:
  - `IfSystem`
  - `CallSystem`
  - `CallTarget`
  - `EntityCallTarget`
  - `EventCallTarget`
  - `SoundControllerCallTarget`
  - `CallArg`

So the next implementation move on systems should be:

1. keep `LetSystem` and `SetSystem` in the core-owned `SystemCore`
2. keep `IfSystem` and `CallSystem` parser rules in `7play-2d` for now
3. resume the statement/expression normalization work enough to introduce shared internal `Statement` / `Expression` boundaries under the explicit DSL surface
4. revisit `IfSystem` once it can recurse over shared statement forms rather than the authored `System` union directly
5. revisit `CallSystem` once call arguments can be modeled as shared expressions with family-owned extensions such as `Vec2Expr`

Practical constraint discovered in the live grammar:

- `.sp2` already allows nested 2D-only systems inside `if` branches
  - e.g. `rotateBy`, `moveBy`, `drawRect`, `setVolume`
- a naive core-owned concrete `IfSystem` rule that recurses only through a core subset would silently narrow valid programs
- so the next production move is **not** “move the concrete `IfSystem` rule into core as-is”
- the real requirement is a statement-block hook pattern where core owns the control-flow syntax shape, while the family language still supplies the concrete statement union available inside branches

Validated spike result:

- the safe Langium-friendly pattern is for the family grammar to provide the concrete recursive `if` parser rule while returning the shared core `IfSystem` type
- that preserves nested family-specific statements inside branches without making core depend downward on the family statement union
- the same pattern also works for `call`
  - core can own the shared `CallSystem` / `CallTarget` / `CallArg` contracts
  - the family grammar can still provide the concrete call-target syntax and call-arg union while returning the shared core `CallSystem` type
