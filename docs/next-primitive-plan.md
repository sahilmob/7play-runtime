# Next Primitive Plan

## Goal

Choose the next language step **after** `visible`, `time`, and `destroy()`.

At this point, the decision is no longer only:

- "which primitive next?"

It is also:

- "are we ready for the first real helper layer?"

This document makes that choice explicit.

## Current Checkpoint

The current primitive base now includes:

- `visible`
- `time`
- `destroy()`

Together, these already cover:

- reversible presence
- temporal gating
- irreversible lifecycle completion

This is enough to support believable authored flows, but it is still not enough for many high-value interaction families. The main missing area is **interaction resolution between entities and targets**.

## Recommendation

The next primitive should be:

- **overlap / zone triggers**

This should come before:

- drag / drop primitives
- the first high-level helper

## Why This Is Next

Drag/drop looks attractive, but it is not the right next foundation.

A drag system without a reusable target/zone interaction model tends to become:

- pointer handling first
- semantics later
- helper design too early

That is backwards.

Overlap / zone triggers are a better next primitive because they unlock:

- drag / place
- runner / avoid
- collect on contact
- target zone reveals
- branch / path triggers
- timed crossing events

They are also a better foundation for later helpers like:

- `droppable`
- `snapTarget`
- `collectible`
- `hazard`
- `goalZone`

So the correct order should be:

1. overlap / zone triggers
2. drag / drop primitives
3. first helper layer built on the proven primitive base

## Classification

- `Primitive`

Why:

- overlap / zone detection is a reusable interaction capability
- it is not tied to one ad family
- it composes with the current primitive base
- many higher-level helpers depend on it

## Composition

Overlap / zone triggers should compose directly with:

- `state`
- `if`
- `time`
- `visible`
- `destroy()`
- movement systems
- touch / drag later

Typical composition shapes:

```txt
events [
  tick update {
    if entity coin overlaps entity goal {
      set state.collected true;
      entity coin.destroy();
    };
  };
];
```

```txt
events [
  tick update {
    if entity player enters zone finish {
      set state.done true;
    };
  };
];
```

This is important because:

- it proves the primitive belongs in gameplay resolution, not only rendering or timing
- it enables both direct authored logic and future helpers

## Lowering

Overlap / zone triggers should be introduced as a primitive, not a helper first.

The first surface should lower directly to backend/runtime detection:

- 2D / Kaplay:
  - area / overlap / collision-style checks
- 3D / Three.js + bitECS:
  - simplified bounding-volume or target-zone checks for the first slice

The important rule is:

- backend mappings may differ internally
- authored semantics should stay shared

We do **not** need a full physics engine abstraction in the first slice.

## Modifiers

First slice:

- no dedicated modifier surface

Likely later modifier directions:

- `overlaps once`
- `enters zone`
- `while overlapping`
- `overlap when expr`

But those should come later, after the base overlap model proves itself.

## Template Impact

This primitive is justified because it improves multiple realistic playable-ad families.

### Primary impacted template

- future `2d / drag-place`

Expected use:

- detect when the dragged item is over the correct slot or zone

Why this matters:

- this is one of the highest-value playable-ad families
- it cannot be expressed cleanly from the current primitive base alone

### Secondary impacted template

- future `2d / lane-runner beat`

Expected use:

- detect contact with collectibles, hazards, or finish zones

Why this matters:

- proves the primitive is not drag-specific
- validates it for motion-driven ads too

### Tertiary impacted template

- future `3d / target-reveal` or `3d / move-into-zone`

Expected use:

- detect when a 3D object enters a goal volume or reveal trigger

Why this matters:

- proves the primitive is cross-dimensional
- keeps the interaction model aligned between 2D and 3D

## Non-Redundancy

Overlap / zone triggers deserve to exist because they are not just:

- a drag helper
- a runner helper
- a collision-engine exposure

They are a reusable interaction-resolution primitive.

They answer:

- "did these objects meaningfully meet?"
- "did this object reach this target area?"

That is a foundational gameplay question across many ad families.

## Why Not a Helper Yet

A helper layer is close, but not yet justified as the very next step.

Reason:

- helpers should be composed from a stable primitive base
- we now have lifecycle and timing primitives
- but we still lack a reusable spatial interaction primitive

If we introduced helpers now, they would either:

- hardcode spatial logic internally
- or invent helper-specific targeting behavior

That would violate the composability model.

So the right path is:

- one more foundational primitive first
- then the first true helper layer

## Why Not Drag First

Drag is a strong candidate, but it should come after overlap / zone triggers because:

- drag needs target semantics to feel product-complete
- overlap primitives can help many families even before drag arrives
- overlap is easier to keep generic
- drag is more input-policy heavy and more modifier-heavy

So:

- overlap is the better primitive
- drag is the better next feature after that

## Proposed First Surface

The first overlap slice should stay small.

Recommended direction:

- overlap checks between named entities
- possibly target-zone checks as a specialized entity or component form

Avoid in the first slice:

- full physics modeling
- forces
- restitution
- mass
- arbitrary collision layers

Keep the first contract at the playable-ad level:

- detect meaningful contact / zone entry

## Validation Scope

First-pass validation should ensure:

- referenced entities/zones exist
- overlap/zone checks are used in valid contexts
- unsupported dimensional combinations are rejected cleanly

No advanced physics validation should be added in the first slice.

## Test Scope

### 2D tests

- parse overlap / zone expressions
- validate basic target existence
- generate correct runtime checks

### 3D tests

- parse overlap / zone expressions
- validate basic target existence
- generate correct runtime checks or target-volume checks

### Acceptance/template checks

Add at least one realistic template proving:

- drag / place target resolution
  or
- collect / reach zone flow

## Implementation Phases

### Phase 1. Decide the narrow authored surface

Define the smallest shared way to express:

- overlap
  or
- zone entry

without overcommitting to physics syntax.

### Phase 2. Shared semantic contract

Make the contract explicit:

- overlap as boolean condition?
- event trigger?
- both later?

Recommendation:

- start as a boolean condition first

### Phase 3. Backend lowering

- Kaplay:
  - area/overlap-style runtime checks
- Three.js + bitECS:
  - simplified bounding/zone checks

### Phase 4. Template proof

- add/update at least one realistic acceptance template
- show the primitive is the missing foundation for drag/place or contact-driven interactions

## Success Criteria

Overlap / zone triggers should be considered successful only if they:

1. improve at least one realistic acceptance template
2. clearly generalize to multiple playable-ad families
3. compose cleanly with `state`, `time`, `visible`, and `destroy()`
4. make the first true helper layer possible without hidden engine-specific logic
