# Raycast Primitive Plan

## Scope

Build a real raycast primitive for gameplay space.

First version:

- returns ordered hits, nearest-first
- queries gameplay participants, not Three.js meshes
- skips inactive / empty / dead participants automatically

Out of scope for v1:

- Three.js `Raycaster`
- mesh intersection
- physics engine integration

## Target Authoring Shape

Commit to real raycast semantics from the start:

```ts
const hits = raycast({
  origin,
  direction,
});
```

Return shape:

- array of hits
- ordered nearest-first
- empty array when nothing is hit

Hit shape:

```ts
{
  target,
  distance,
  point?,
}
```

## Runtime Contract

The runtime helper must:

1. iterate raycast participants
2. ignore inactive candidates
3. compute hit distance along the query direction
4. sort hits nearest-first
5. return a stable hit array

v1 can operate over:

- collection-backed state
- ECS-backed entity state

It does not need mesh geometry.

## Implementation Strategy

v1 implementation strategy:

- grid / tile-map traversal
- DDA-style or equivalent directional stepping through logical cells

This is the right first algorithm because:

- Pixel Flow is a discrete board
- the board already lives as collection-backed cell state
- first-hit semantics map naturally to cell traversal order

Do not start with:

- quadtree
- BVH
- broad freeform spatial partitioning
- Three.js mesh ray intersection

Those can come later if other templates justify them.

## Participation Rules

Objects participate in raycasts only when gameplay/runtime state says they are active.

Examples:

- destroyed entities: excluded automatically
- inactive entities: excluded automatically

This means authors should not provide candidate sets manually.

This plan assumes a runtime activation model described in:

- [/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/entity-activation-design.md](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/entity-activation-design.md)

## Pixel Flow Implementation Plan

### Step 1. Define the helper API

- lock `raycast({ origin, direction })`
- lock hit array shape
- define how `direction` is represented
- define how authors access the first hit

### Step 2. Implement runtime helper

- add gameplay-space raycast helper in runtime
- support collection-backed and ECS-backed participants
- support state-based participation filtering
- return ordered hits
- use grid/tile traversal for the first implementation

### Step 3. Add runtime tests

Cover:

- nearest-hit selection
- inactive candidate skipping
- no-hit empty array
- deterministic ordering for equal or adjacent candidates

### Step 4. Use it in Pixel Flow

Replace:

- stored `perimeter`
- manual perimeter recomputation
- generated candidate arrays per conveyor segment
- long first-match attack logic

With:

- `raycast({ origin, direction })`
- use the first hit
- if color matches, deactivate the hit cell

### Step 5. Prove simplification

Record that Pixel Flow now:

- no longer stores `perimeter`
- no longer generates manual first-hit chains
- no longer manually encodes attack ordering in authored logic

### Step 6. Generalize once

Use the same primitive in one more template before widening the feature.

## bitECS Integration

v1 backend shape:

- runtime helper executes the raycast
- participants come from collection-backed or ECS-backed gameplay state
- participation comes from state, not visuals
- traversal is grid/tile based for the first implementation

What ECS handles:

- destroyed entities disappear from participation naturally

What the helper handles:

- persistent but inactive participants are skipped

## Later Widening

Only after the grid/tile implementation is proven should we consider:

- spatial hash
- broader freeform world-participant raycast
- true mesh/world raycasting

## Definition Of Done

Done when:

1. `raycast({ origin, direction })` exists and is tested
2. it returns ordered hits
3. Pixel Flow uses it for board attack selection
4. `perimeter` is removed from Pixel Flow
5. manual candidate-order attack logic is removed from Pixel Flow
6. inactive cells are skipped automatically
7. one second template proves the primitive is generic
