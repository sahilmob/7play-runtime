# Next Primitive Plan

## Goal

Progress the language using the lower-level surface we now have, without reintroducing family-specific Whiteout helpers.

The working rule is:

1. add the smallest justified language surface
2. lower it into normalized IR / analysis
3. validate on lowered facts
4. keep generator/runtime logic primitive, reusable, and ECS-friendly

## Current State

The language now has the more generic core we were aiming for:

- state
- `if`
- `repeat`
- `set`
- `let`
- overlap lifecycle
  - `enter`
  - `exit`
  - `while overlapping`
- drag / touch lifecycle
- prefabs
- spawn layouts
- repeated template instancing
  - `render prefab ...`
  - `render entity ...`
  - repeated instances go through the runtime entity pipeline

The earlier Whiteout-specific helpers have been removed:

- `sourceZone`
- `buildZone`
- `goalZone`
- `collectFor`
- `receiveFrom`
- `completeBuild`
- `unlockOnComplete`
- `revealOnComplete`
- `regrow`

That means the language is now proving Whiteout-style mechanics through primitives instead of helper-specific syntax.

## What The Whiteout-Style Gap Is Now

The remaining gaps are no longer about resource transfer syntax.

They are more structural:

- how to express larger board layouts cleanly
- how to express repeated entity composition ergonomically
- how to express progression/state changes readably without helper APIs
- how to keep repeated gameplay visuals and repeated gameplay entities conceptually aligned

So the next primitive work should stay focused on:

- layout
- composition
- progression ergonomics

not on reintroducing mechanic-specific helpers.

## Next Phases

### Phase 1: Repeated composition ergonomics

We already have repeated template instancing, but the authored surface is still fairly explicit.

The next worthwhile direction is to improve ergonomics around:

- repeated child/entity composition
- repeated stack-like visuals
- repeated board props

without collapsing back into render-only shortcuts.

The key constraint is:

- keep `repeat` as the core control-flow primitive
- build nicer composition/forms above it only if repetition patterns clearly stabilize

### Phase 2: Board/layout semantics

We now have spawn layouts, but the authored surface for larger board composition can still get noisy.

The next reusable layer should likely be about:

- named anchors
- reusable placement semantics
- clearer board-area intent

not about Whiteout-specific “resource site” or “build site” helpers.

### Phase 3: Progression readability

Whiteout-style flows still need:

- unlock/reveal sequencing
- milestone-driven capability upgrades
- clearer next-objective readability

But these should remain expressed through:

- state
- visibility
- normal systems/events

until a genuinely reusable pattern emerges across more than one family.

## What We Should Not Do Yet

Do not jump back to:

- family-specific zone helpers
- family-specific transfer helpers
- family-specific regrowth helpers
- one-off progression sugar

Those were useful probes, but they are no longer the desired direction.

We also should not jump too early to:

- mandatory grid-based world modeling
- generic inventory/resource taxonomies
- heavyweight runtime procedural generation

unless multiple families justify those abstractions.

## Immediate Next Step

The next implementation step should be one of:

1. improve repeated composition ergonomics on top of `repeat`
2. improve board/layout authoring on top of `spawn` + prefabs
3. improve progression readability using state/visibility/event primitives only

## Success Criteria

This phase is successful if:

1. Whiteout-style authored flows stay expressible without helper-specific APIs
2. repeated composition feels like normal entity authoring, not a special render side path
3. new abstractions are justified by repeated usage across families, not one prototype
4. the runtime continues moving toward ECS-owned entity behavior and world-owned context
