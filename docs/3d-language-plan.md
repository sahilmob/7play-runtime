# 3D Language Plan

## Goal

Define the first concrete `7play-3d` contract before writing grammar, services, validators, or generation code.

This plan should produce:

- a minimal authored `.sp3` surface
- a clear ownership split between `7play-core` and `7play-3d`
- a first Three.js + bitECS-oriented runtime contract
- a phased implementation path with low regression risk

## Non-Goals

This plan is not trying to:

- fully model Three.js + bitECS as a DSL
- design every future 3D feature now
- build the higher-level playable-ad layer yet
- unify all 2D and 3D constructs prematurely
- redesign code generation and editor UX in the same pass

The target is a **minimal, defensible 3D authored language** that fits the current architecture.

## Starting Point

The language package is now structured for additive family work:

- `7play-core`
  - primitive scalar / boolean / string mechanics
  - shared statement / expression markers
  - shared generic ref/access/call shape
- `7play-2d`
  - vec2 surface
  - 2D capability semantics
  - 2D components / systems / events
  - KAPLAY-oriented authored surface

So `7play-3d` should:

- reuse core
- avoid inheriting 2D semantics
- define only the 3D family-owned surface it actually needs

## Design Principles

### 1. Keep the family split honest

Core should remain primitive.

`7play-3d` should own:

- 3D vectors
- 3D transforms
- 3D capability vocabulary
- 3D components / systems / events
- Three.js + bitECS-oriented runtime assumptions

### 2. Keep the authored DSL explicit

We should preserve the same style we chose for 2D:

- explicit components
- explicit systems
- explicit events
- explicit top-level sections

We are not flattening 3D into a generic expression language.

### 3. Start with the smallest useful 3D surface

The first version should only include enough to:

- place objects in 3D space
- render visible models
- move / rotate / scale entities
- react to simple events
- support a simple playable-ad style interaction loop

### 4. Prefer family-neutral names only when they are truly shared

Prefer names that stay as close as possible to the 2D authored surface, unless that creates a bad fit for the 3D backend.

Examples:

- `pos` should stay close to the 2D naming model if possible
- `rotate` / `rotateBy` should stay close to the 2D naming model if possible
- `dir` may still become `forward` or a different 3D concept if 3D semantics require it
- `width` / `height` should not be assumed as 3D entity properties

## Target Authored Entry Point

Initial mapping:

- `.sp2` -> `7play-2d`
- `.sp3` -> `7play-3d`

`7play-core` remains shared and authorable in principle, but not the practical entry point.

## First 3D Authored Surface

## Program Shape

Initial top-level shape should mirror current authored ergonomics:

- `entity`
- `config`
- maybe `models`
- maybe `sounds`

Recommended first `Program3D` shape:

```txt
config { ... };
models [ ... ];
sounds [ ... ];
entity { ... };
```

Where:

- `models` is the 3D asset section
- `sounds` can be kept if the current shared/runtime assumptions still make sense
- `entity` remains the root scene object

## Entity Shape

Keep the same authored structural categories:

- `children`
- `components`
- `systems`
- `events`

That gives us UI/builder continuity and keeps the authored shape familiar.

## First 3D Value Types

### Shared from core

- `ScalarExpr`
- `StringExpr`
- `BooleanExpr`
- generic refs/access/calls

### New 3D-owned value types

- `Vec3Expr`
- `Vec3LiteralExpr`

Optional later:

- `QuatExpr`
- `ColorExpr`
- screen-space `Vec2Expr` if UI-like 3D overlays need it

Recommendation for first pass:

- add `Vec3Expr`
- do **not** add quaternion-specific syntax yet
- keep rotations scalar-friendly at the authored level if possible

## First 3D Capability Model

The first capability model should stay minimal, scene-oriented, and as close as possible to current 2D authored concepts.

Recommended first entity properties:

- `pos`
- `rotate`
- `scale`

Possible later:

- `forward`
- `visible`
- `enabled`
- material-facing properties

### First capability contract

| DSL name | Value type | Nested access        | Assignable | Three.js + bitECS mapping   |
| -------- | ---------- | -------------------- | ---------- | --------------------------- |
| `pos`    | `vec3`     | `.x/.y/.z -> scalar` | not yet    | entity local position       |
| `rotate` | `vec3`     | `.x/.y/.z -> scalar` | not yet    | entity local Euler rotation |
| `scale`  | `vec3`     | `.x/.y/.z -> scalar` | not yet    | entity local scale          |

First-pass rules:

- expose only these three transform capabilities
- require the corresponding component to exist before access is valid
- keep assignment disabled until the backend and statement surface are explicit enough
- keep the names aligned with 2D where possible:
  - `pos`
  - `rotate`
  - `scale`

### Capability design rule

Only expose capability names that:

- have a clear stable meaning in the language
- are likely to survive beyond the first backend
- are useful for playable ads immediately

So avoid dumping Three.js + bitECS API details directly into the grammar.

## First 3D Components

Recommended first component set:

- `pos <Vec3Expr>`
- `rotate <Vec3Expr>`
- `scale <ScalarExpr | Vec3LiteralExpr>`
- `model <ModelRef>`
- `enabled <BooleanExpr>` if needed early

Possible Three.js + bitECS-specific components to defer:

- rigidbody
- collision
- light
- camera

Recommendation:

- do **not** start with physics
- do **not** start with cameras as a first-class grammar feature unless a concrete ad need requires it

## First 3D Systems

Recommended first systems:

- `moveBy <Vec3Expr>`
- `moveTo <Vec3Expr>`
- `rotateBy <Vec3Expr>`
- `set ...`
- `let ...`
- `if ...`
- `log ...`

Possible later:

- look-at/orient systems
- tween-like systems
- camera follow
- orbit controls

Recommendation:

- first 3D systems should mirror the existing 2D authoring patterns where possible
- but use 3D value types and capability names

## First 3D Events

Recommended first event set:

- update
- touch/click interaction event if directly useful for ads

Possible later:

- pointer enter/leave
- drag
- collision-trigger events

Recommendation:

- keep the first event set tiny
- only add events that are clearly needed for playable-ad interactions

## First 3D Asset Model

Recommended first asset section:

- `models [name "src"]`

Possibly later:

- materials
- textures
- animations

Recommendation:

- begin with only model references for the first pass
- keep material and animation concerns out of the first pass unless the Three.js + bitECS target absolutely needs them for a useful demo

## First Backend Assumption

Backend target for the first 3D pass:

- Three.js + bitECS only

This means:

- 3D runtime/codegen can initially assume Three.js + bitECS semantics
- the language should still avoid direct Three.js + bitECS API leakage where possible

Examples of acceptable first-pass assumptions:

- model entities are rendered through Three.js + bitECS model/container concepts
- transforms map to Three.js + bitECS entity transforms

Examples to avoid encoding in grammar:

- raw Three.js + bitECS script API names
- low-level engine method names as authored language surface

## Ownership Matrix

| Area                                  | Owner        | Notes                                 |
| ------------------------------------- | ------------ | ------------------------------------- |
| scalar/boolean/string mechanics       | `7play-core` | already shared                        |
| generic ref/access/call shape         | `7play-core` | semantics supplied by family layer    |
| vec3 values                           | `7play-3d`   | new family type                       |
| 3D property vocabulary                | `7play-3d`   | `position`, `rotation`, `scale`, etc. |
| model assets                          | `7play-3d`   | not core                              |
| 3D components                         | `7play-3d`   | explicit DSL surface                  |
| 3D systems                            | `7play-3d`   | explicit DSL surface                  |
| 3D events                             | `7play-3d`   | explicit DSL surface                  |
| Three.js + bitECS codegen assumptions | `7play-3d`   | backend-facing                        |

## First Implementation Phases

### Phase 0: Contract Lock

Before code:

- approve the first `Program3D` shape
- approve the first `Vec3Expr` shape
- approve the first component/system/event lists

Success criteria:

- no open architecture ambiguity on the first 3D authored surface

### Phase 1: Grammar Skeleton

Create:

- `seven-play-3d.langium`
- minimal `Program3D`
- `Vec3Expr`
- minimal entity/component/system/event unions

Success criteria:

- `langium:generate` passes
- `.sp3` service can be instantiated

### Phase 2: Service and Validator Wiring

Add:

- `src/three-d/services.ts`
- `src/three-d/validation/...`
- `src/three-d/semantics/...`

Success criteria:

- `7play-3d` composes cleanly beside `7play-2d`
- no cross-family leakage into 2D

### Phase 3: Semantic Capability Model

Implement:

- 3D member/access legality
- 3D completion behavior
- 3D expression-kind checks for vec3/scalar/boolean contexts

Success criteria:

- invalid 3D property accesses fail semantically
- editor completions are family-correct

### Phase 4: Minimal Three.js + bitECS Generation

Implement enough codegen for:

- root entity
- child entities
- model asset loading/reference
- position/rotation/scale
- a small system subset

Success criteria:

- one real `.sp3` sample generates working Three.js + bitECS output

### Phase 5: First Demo / Fixture Pass

Add:

- parsing tests
- validation tests
- semantic access tests
- one generation integration sample

Success criteria:

- `.sp3` path is green in the same way `.sp2` is today

## Resolved Decisions

These are now locked for the first 3D pass:

1. Keep the authored surface as close as possible to 2D:
   - prefer `pos`, `rotate`, `scale`
   - keep familiar system names like `moveBy`, `moveTo`, `rotateBy`
2. Use whatever fits Three.js + bitECS best for rotation in the first pass:
   - default to `Vec3Expr`
   - do not introduce a separate rotation type yet
3. Keep `sounds` in the first `.sp3` version
4. Keep the first asset pass to `models` only
5. Use a tap/collect playable-ad style example as the first acceptance target

## First Acceptance Target

The first `.sp3` success case should be a simple tap/collect style 3D playable-ad interaction:

- visible model assets in a 3D scene
- a movable/collectable target
- one simple interaction loop
- optional sound feedback
- minimal but real Three.js + bitECS output

## Immediate Next Step

Start **Phase 1: Grammar Skeleton**.
