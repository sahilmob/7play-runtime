# Spatial Query Follow-Up Plan

## Current State

We already have a working first spatial-query primitive:

```ts
const hits = raycast({
  origin,
  direction,
});
```

Current implemented behavior:

- returns ordered hits, nearest-first
- operates in gameplay/runtime space, not through Three.js `Raycaster`
- filters by runtime participation:
  - alive
  - active
  - visible
  - `Raycastable`
- returns hit records with:
  - `target`
  - `distance`
  - `point`
  - metadata such as collection item index when available

Pixel Flow already uses it successfully.

So this is no longer a “design from zero” problem.
The next job is to stabilize what this primitive means before more templates depend on it.

## What Changed From The Original Plan

The first design direction assumed:

- grid / tile traversal
- Pixel Flow cells would likely use `deactivate(...)`

What we actually built instead:

- a generic gameplay-space entity raycast
- runtime-side hit testing over participating entities
- Pixel Flow currently destroys hit cells instead of deactivating them

This is acceptable for now, but the document should reflect it honestly:

- current implementation is more generic than a board-only grid query
- current implementation is less specialized than a true discrete board traversal

## Why This Is The Next Follow-Up

Other recent primitives are in a better state:

- `destroy(...)`
- `activate(...)` / `deactivate(...)`
- `collection(...)`

Those now have a fairly coherent authored and runtime story.

`raycast(...)` works, but its long-term semantics are still the least settled:

- gameplay-space vs renderer-space
- 2D vs 3D query modes
- generic entity raycast vs future grid/discrete query helpers
- participation/filter rules

That makes spatial query the most likely place for future debt if we leave it vague.

## Current Contract

The current `raycast(...)` contract should be treated as:

```ts
const hits = raycast({
  origin,
  direction,
});
```

Meaning:

- cast through gameplay/runtime participants
- do not require authors to provide candidates manually
- return ordered hits nearest-first
- skip non-participating entities automatically

Default participation for v1:

- must be alive
- must be active
- must be visible
- must be marked `raycastable`

This matches the current runtime behavior and the activation model.

## What We Should Lock Next

### 1. Keep this as gameplay-space raycast

Do not reinterpret the existing primitive as raw Three.js mesh raycasting.

The right meaning for current `raycast(...)` is:

- gameplay-space spatial query

not:

- renderer/mesh intersection query

If we later add renderer/world raycasting, it should be a separate mode or sibling primitive.

### 2. Decide how 2D and 3D fit

This is the main next design question.

The current surface already takes:

- `origin`
- `direction`

That is compatible with both 2D and 3D.

So the preferred direction is:

- keep one author-facing family
- allow backend/query mode widening later

Likely path:

- current mode remains general gameplay-space raycast
- later define:
  - how 2D queries project/interpret the ray
  - whether explicit mode/config is needed

## 2D / 3D Widening Decision

The preferred direction is:

- one shared `raycast(...)` primitive family
- keep the current authoring shape:
  - `{ origin, direction, maxDistance? }`
- do not split immediately into separate 2D and 3D authoring APIs

Reason:

- the current surface already fits both dimensions
- splitting too early would create naming and migration debt before we know the real differences
- the runtime/backend can interpret the same authored shape differently per language family or backend mode later

### What should stay shared

These should remain shared across 2D and 3D unless proven otherwise:

- helper name: `raycast`
- nearest-first hit ordering
- hit array result shape
- participation semantics:
  - active
  - visible
  - raycastable
- gameplay-space meaning by default

### What can vary by dimension later

These are backend/family interpretation details, not reasons to fork the primitive yet:

- how `origin` and `direction` are projected in 2D
- whether 2D ignores one axis or projects into a gameplay plane
- how hit bounds are computed
- whether 3D later supports a richer world/mesh mode

### Recommended interpretation model

Treat `raycast(...)` as:

- a shared gameplay query primitive

Then let each backend/family define:

- the gameplay query space it casts through

So:

- 2D can interpret it in planar gameplay space
- 3D can interpret it in volumetric gameplay space

without changing the authored API.

### What not to add yet

Do not add these now:

- `raycast2D(...)`
- `raycast3D(...)`
- explicit backend flags on the helper
- mesh/world mode on the same first-class surface

Only add extra mode/config once a real second family or backend makes the ambiguity concrete.

### Next acceptance bar

This widening decision is good enough for now if:

1. current `raycast(...)` stays stable as gameplay-space query
2. a future 2D backend can interpret the same authored shape without API breakage
3. a future 3D backend can either:
   - keep the same gameplay-space meaning
   - or add a separate richer world/mesh query without redefining the existing helper

### 3. Decide whether grid/discrete queries stay under raycast or split out

Pixel Flow proved that generic gameplay raycast can work for a board game.

But we should still decide later whether discrete board helpers belong as:

- refinements of `raycast(...)`

or:

- a separate grid/board query family

No new board-specific primitive is justified yet.
But we should keep that fork explicit.

### 4. Clarify the inactive/destroyed visual model

Current Pixel Flow uses:

- `destroy(...)` on hit cells

That is fine for the current prototype.

But if later we want:

- holes
- cracked tiles
- persistent empty slots

then the model will likely shift toward:

- persistent slot entity or slot data
- `deactivate(...)` or a richer state transition for the destroyed token

That is not a blocker for raycast today, but it is part of the same follow-up family.

## Implementation Follow-Up Plan

### Step 1. Lock the current meaning in docs

- raycast means gameplay-space query
- not Three.js mesh raycast
- current participation is `alive && active && visible && raycastable`

### Step 2. Add one more proof case

Use `raycast(...)` in one second template or test scenario so it is not Pixel-Flow-only proof.

Goal:

- prove the primitive is generic enough to keep

### Step 3. Decide 2D / 3D widening strategy

Write a short design note covering:

- whether one primitive family handles both
- whether the current `{ origin, direction }` shape is sufficient
- whether mode/config is needed later

### Step 4. Reevaluate grid/discrete follow-up only after that

Only once the above is clear should we decide whether to add:

- board/grid query helpers
- or keep all current work under the raycast family

## What Not To Do Next

Do not do these immediately:

- replace current `raycast(...)` with Three.js `Raycaster`
- rush in a separate 2D-only API
- add a Pixel-Flow-specific board-query DSL
- redesign hit cells around inactive-slot visuals before we need that gameplay

## Definition Of Done For This Follow-Up

This follow-up is complete when:

1. the doc reflects the implementation we actually have
2. the current meaning of `raycast(...)` is locked as gameplay-space query
3. a second proof case exists outside Pixel Flow
4. the next widening decision is narrowed to:
   - 2D/3D family design
   - and whether discrete/grid helpers stay inside or outside that family
