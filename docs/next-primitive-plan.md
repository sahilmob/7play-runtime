# Next Primitive Plan

## Goal

Choose the first post-3D-demo primitive slice and define a small implementation plan that is:

- cross-family
- useful in both 2D and 3D
- directly motivated by playable-ad authoring
- small enough to land without reopening the whole architecture

## Recommendation

The first next primitive should be:

- **visibility / enabled lifecycle**

This should come before:

- destroy / remove
- timers
- drag / drop
- overlap / zone triggers

## Template Impact

This primitive is justified because it improves multiple realistic templates immediately.

### Primary impacted template

- `3d / tapCollectPrototype`

Current limitation:

- the collectible becomes logically collected
- but it still remains visible and still reads like a live object in the scene

Improvement after `visible`:

- the collectible can become hidden once collected
- the authored intent matches the visual result
- the template feels more like a real playable ad and less like a raw engine demo

Expected authored improvement:

```txt
state [
  boolean collected false;
];

components [
  visible !state.collected;
];
```

Why this is better:

- no custom removal logic needed
- no backend-specific hack needed
- state drives presentation directly
- interaction outcome is much clearer to the player

### Secondary impacted template

- future `3d / reveal-transform` acceptance template

Expected use:

- hide the "before" object when interaction succeeds
- show the "after" object

Why this matters:

- proves `visible` is not just for collect ads
- validates it across another major playable-ad family

### Tertiary impacted template

- future `2d / reveal-fix` or `2d / tap-collect` template

Expected use:

- hide claimed/repaired/replaced objects
- reveal transformed reward/result state

Why this matters:

- proves `visible` is cross-dimensional
- keeps the primitive in the shared language direction rather than making it a 3D-only patch

## Proof of Value

`visible` should be considered successful only if it produces at least these improvements:

1. the 3D tap/collect template becomes visually truthful after collection
2. the same primitive is clearly reusable for reveal/transform templates
3. the feature removes ad-authoring boilerplate instead of just shifting it

If `visible` cannot satisfy those three points, it should be reconsidered before implementation.

## Why This Primitive First

From the playable-ad strategy, visibility is the highest-leverage next addition because it helps across many ad families:

- tap / collect
- reveal / transform
- choice / branch
- drag / place
- merge / combine
- runner / avoid

It is also a better first lifecycle primitive than `destroy()` because:

- it is reversible
- it is easier to validate and debug
- it supports more ad patterns immediately
- it avoids early commitment to removal semantics

## Product-Level Use Cases

### 1. Collected item disappears

Examples:

- coin disappears after tap
- reward card flips/hides
- claimed object fades out later

### 2. Before / after reveal

Examples:

- dirty object hidden, clean object shown
- closed chest hidden, open chest shown
- obstacle hidden after action

### 3. Guided staged interaction

Examples:

- phase 1 objects shown
- phase 2 objects revealed
- CTA shown only after success

### 4. Choice / branch presentation

Examples:

- selected path remains visible
- unchosen options disappear

## Language-Level Target

This should be a **shared primitive contract** with family-owned runtime semantics.

### Core ownership

Core should own:

- the conceptual lifecycle/visibility contract
- expression-kind expectations
- shared validation shape if possible

### Family ownership

2D and 3D should own:

- concrete component grammar
- concrete runtime mapping
- any backend-specific effect on rendering/updating

## Proposed First Surface

## Component form

Start with an explicit component:

```txt
components [
  visible true;
];
```

This fits the current authored DSL style best.

Why component first:

- aligns with existing component-based surface
- easy to read in both 2D and 3D
- naturally persistent

### Value type

`visible` should accept:

- `BooleanExpr`

So this is legal:

```txt
visible !state.collected;
```

## Statement form

Do **not** add `show()` / `hide()` in the first slice.

Those can come later if they are still useful.

For the first implementation, authors can express state-driven visibility through:

- `visible state.someFlag`
- `set state.someFlag true`

That keeps the surface smaller and more uniform.

## Semantics Contract

The minimum contract should be:

- hidden entities are not rendered
- hidden entities do not receive targeted interaction

Open question for first pass:

- should hidden entities still run systems/events?

Recommended first behavior:

- hide rendering
- disable targeted interaction
- keep general update/event execution unchanged for now

Reason:

- smallest safe slice
- avoids conflating `visible` with `enabled`

Then later:

- add `enabled`
- or decide whether `enabled` is needed separately

## Backend Mapping

## 2D / KAPLAY

Likely mapping:

- entity hidden via render visibility property or render suppression
- targeted interaction should treat invisible entities as non-interactive

## 3D / PlayCanvas

Likely mapping:

- entity visibility via render/model enabled state or hierarchy disable of renderable child nodes
- raycast targeting should ignore hidden entities

Implementation note:

- we should keep the authored language generic even if backend mappings differ internally

## Validation Scope

First-pass validation should ensure:

- `visible` receives a boolean expression
- component appears in valid entity component contexts

No extra policy should be added in the first pass.

## Test Scope

### 2D tests

- parse `visible true`
- parse `visible !state.collected`
- reject `visible 1`
- generation reflects hidden-state mapping

### 3D tests

- parse `visible true`
- parse `visible !state.collected`
- reject `visible 1`
- generation reflects hidden-state mapping
- targeted tap path ignores hidden entities

### Demo/acceptance checks

Small follow-up acceptance use:

- collectible becomes hidden after first tap

That gives us a visible product payoff immediately.

## Implementation Phases

## Phase 1. Grammar + AST

Add `visible` component to:

- `7play-2d`
- `7play-3d`

Keep the expression/value contract shared.

## Phase 2. Validation + Resolution

Add boolean-kind validation and any shared helpers needed.

## Phase 3. Backend Generation

Map visibility to:

- KAPLAY
- PlayCanvas

And ensure targeted interaction respects hidden state.

## Phase 4. Acceptance Update

Update the 3D demo sample to:

- hide the collectible after collection

Optionally add a 2D sample later.

## Explicit Non-Goals

This plan does not include:

- `destroy()`
- `enabled`
- spawn / remove / replace
- timers
- drag / drop
- overlap/collision

Those should be planned after visibility lands.

## Follow-On Order

If `visible` lands cleanly, the next primitives should be:

1. `destroy()` / remove lifecycle
2. timers / elapsed helpers
3. drag / drop
4. overlap / target-zone triggers

## Success Criteria

This primitive is complete when:

- both 2D and 3D can express boolean-driven visibility
- visibility can be derived from shared state
- hidden entities no longer behave like visible interactive targets
- the feature clearly improves at least one real playable-ad sample
