# Next Primitive Plan

## Goal

Choose the next language step after the current 3D/runtime cleanup and after landing:

- `visible`
- `time`
- `destroy()`
- `overlaps(...)`

The next gap is no longer lifecycle or spatial query. It is **direct manipulation**.

## Current Checkpoint

The current primitive base now covers:

- reversible presence
- timing
- irreversible lifecycle
- boolean spatial resolution

That is enough for:

- tap / collect
- reveal / replace
- move-into-zone
- overlap-triggered beats

But it is still not enough for one of the highest-value playable-ad families:

- drag / place

## Recommendation

The next primitive slice should be:

- **drag lifecycle primitives**

This should come before:

- `draggable` / `droppable` helpers
- more pattern-specific target helpers

## Why This Is Next

Now that `overlaps(...)` exists, drag/drop no longer needs to smuggle spatial resolution inside a helper.

That means we can introduce drag as a real primitive layer:

- pointer capture / ownership
- target following
- release

And then compose it with:

- `overlaps(...)`
- `state`
- `if`
- `destroy()`
- `visible`

to form actual drop behavior.

That is the right composition order.

## Classification

- `Primitive`

Why:

- drag lifecycle is reusable across many playable-ad families
- it is not just a convenience wrapper for one template
- helpers like `draggable` should lower into it later

## Composition

Drag primitives should compose directly with:

- `state`
- `if`
- `touchStart`
- `touchMove` or equivalent move-phase input
- `touchEnd` or equivalent release-phase input
- `overlaps(...)`
- `visible`
- `destroy()`

Typical composition shape:

```txt
events [
  dragStart {
    set state.dragging true;
  };
  dragMove {
    if state.dragging {
      moveTo pointer.world;
    };
  };
  dragEnd {
    if overlaps(piece, slot) {
      set state.placed true;
    };
  };
];
```

This matters because:

- drag alone is not the value
- drag + overlap + state is the reusable interaction family

## Lowering

The first slice should be primitive, not helper-first.

Recommended first authored surface:

- `dragStart`
- `dragMove`
- `dragEnd`

These should lower to backend/runtime input handling:

- 2D / Kaplay:
  - pointer ownership
  - screen/world movement updates
- 3D / Three.js + bitECS:
  - picked entity ownership
  - projected movement plane or constrained world movement
  - release dispatch

Important rule:

- the authored semantics should stay shared
- the runtime projection details may differ by backend

## Modifiers

First slice:

- no dedicated modifier syntax yet

Likely later directions:

- `dragMove when expr`
- `dragEnd once`
- `dragStart if expr`
- constrained drag helpers later

But those should come after the base lifecycle proves itself.

## Template Impact

This primitive is justified because it improves multiple realistic playable-ad families.

### Primary impacted template

- future `2d / drag-place`

Expected use:

- pick an item
- move it with the pointer
- release over the correct zone

Why this matters:

- this is one of the most common playable-ad families
- it cannot be honestly represented with tap-only primitives

### Secondary impacted template

- future `2d / sort-into-slot`

Expected use:

- drag one of several items
- check correct target on release

Why this matters:

- proves the primitive supports multi-target interactions
- validates reuse beyond one-piece placement

### Tertiary impacted template

- future `3d / drag-to-zone`

Expected use:

- drag a 3D object toward a target volume
- resolve success through `overlaps(...)` on release

Why this matters:

- proves the primitive is not 2D-only
- keeps the language aligned across dimensions

## Non-Redundancy

Drag lifecycle primitives are not:

- a helper alias
- a target-zone alias
- a one-off ad gimmick

They answer a foundational interaction question:

- "is the user currently manipulating this object directly?"

That is a distinct primitive from:

- `touchStart`
- `overlaps(...)`
- movement systems

## Why Not a Helper Yet

A helper like `draggable` is close, but not yet the right first step.

Reason:

- we should first prove the lifecycle shape
- we should first see how it composes with overlap and release logic
- then a helper can lower into the stable primitive form

If we introduced `draggable` first, it would force hidden policy too early:

- how movement is constrained
- when capture starts
- what release means
- how drop success is resolved

That is better learned from the primitive slice first.

## Proposed First Surface

First authored surface:

- `dragStart`
- `dragMove`
- `dragEnd`

These should be event-family primitives, not statements.

That keeps them aligned with:

- `touchStart`
- `update`

and makes them easy to compose with state and overlap checks.

## Recommended Follow-On Order

After drag lifecycle primitives:

1. drop resolution patterns using `overlaps(...)`
2. first helper layer:
   - `draggable`
   - `droppable`
   - `goalZone`
3. then modifier-system work if repeated gating patterns justify it

## Implementation Boundary

Do not do all of drag/drop at once.

Phase 1 should only prove:

- entity drag start
- entity drag follow
- entity drag end

Do not include yet:

- snapping
- inertia
- easing
- auto-return
- constrained axes helpers
- drop correctness helpers

Those belong in later helpers or modifiers.

## Acceptance Criteria

The primitive is successful when:

1. a realistic `2d / drag-place` template becomes runnable
2. the primitive composes cleanly with `overlaps(...)`
3. the authored form stays primitive-first and readable
4. the runtime policy remains backend-specific without leaking into the DSL

## Next Step

Implement the first drag lifecycle slice:

- define the event surface
- lower it in 2D and 3D
- prove it in one real drag-place acceptance template
