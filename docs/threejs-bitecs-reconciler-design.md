# Three.js + bitECS Reconciler Design

## Purpose

Define a retained-render reconciliation model for the current `threejs` backend that:

- works with the existing TS-native DSL
- preserves the current `render(...)` authoring model
- fits the current Three.js + bitECS runtime architecture
- fixes stale rendered-instance bugs without switching to a different framework

This is a design for **our own reconciler layer**, not a proposal to adopt React Three Fiber or ECSY as a runtime dependency.

## Why This Exists

The current Pixel Flow prototype exposed a likely reconciliation bug:

- a prop remains visible in the drop zone after `state.occupied` becomes `false`

That strongly suggests:

- state is changing correctly
- the rendered instance is being retained
- cleanup is not happening when the render branch stops emitting

So the problem is not primarily:

- event ordering
- bitECS state mutation
- missing gameplay primitives

It is a retained-render ownership and cleanup problem.

## Constraints

The reconciler must fit these constraints:

- Three.js remains the scene graph/runtime presentation layer
- bitECS remains the gameplay/runtime ECS layer
- compiler-generated output remains plain JS/TS, not React
- authored `if`, `for`, and `render(...)` stay TS-native
- no separate repeated-render DSL should be reintroduced

## Non-Goals

This design does **not** aim to:

- introduce React into the runtime path
- replace bitECS with ECSY or another ECS
- become a general UI reconciler
- interpret arbitrary scene trees at runtime

It only needs to solve:

- compiler-generated retained render ownership
- stable update/reuse/teardown of rendered runtime entities

## External References

We are not adopting these directly, but their ideas are relevant:

- React Three Fiber:
  - good reference for keyed mount/update/unmount
- ECSY / ecsy-three:
  - good reference for ECS-to-Three lifecycle boundaries
- Three.js scene graph:
  - underlying add/remove ownership model

## Current Model

Today the generated backend already has a retained-render flavor:

- compiler output emits `render(...)`
- runtime/generator uses helper(s) like `__reconcileRepeatedEntity(...)`
- rendered objects become actual runtime entities and Three.js objects

So the missing piece is not “invent retained rendering.”
It is:

- make retained ownership explicit
- track current-frame emissions correctly
- remove stale instances when emissions disappear

## Core Design

## 1. Render Owner

A **render owner** is the runtime entity whose update pass emits `render(...)` calls.

Examples:

- `dropZone`
- `rack`
- `worker`
- a rendered prefab instance with its own update system

The owner is the unit of reconciliation.

Every retained rendered child instance must belong to exactly one owner.

## 2. Render Key

A **render key** identifies one retained rendered output under one owner.

The key should be:

- stable across frames when the same logical rendered child is re-emitted
- specific enough to distinguish siblings under the same owner

Examples:

- explicit loop/item-derived keys
- generated keys from stable callsite + stable loop binding identity

The reconciler should treat the pair:

- `(owner, key)`

as the retained identity.

## 3. Retained Render Record

For each `(owner, key)` pair, runtime should keep a retained record containing at least:

- rendered runtime entity id
- associated Three.js object/group root
- template/prefab identity used to create it
- last frame stamp or last-seen generation

Possible shape:

```ts
type RetainedRenderRecord = {
  entity: number;
  object: Object3D;
  templateId: string;
  lastSeenFrame: number;
};
```

This does not need to be ECS-backed initially.  
A runtime-side registry is enough.

## 4. Per-Owner Frame Emission Set

During each owner update pass, runtime must track:

- which keys were emitted in the current frame for that owner

Possible shape:

```ts
Map<OwnerEntity, Set<string>>;
```

Lifecycle:

1. begin owner render pass
2. clear current-frame emitted-key set for that owner
3. every `render(...)` call marks one key as emitted
4. end owner render pass
5. compare current emitted keys against retained keys
6. teardown retained keys that were not emitted

This is the core missing behavior likely causing the Pixel Flow bug.

## 5. Reconciliation Algorithm

For each `render(...)` emission under an owner:

1. compute `(owner, key)`
2. mark `key` as emitted this frame
3. if retained record exists:
   - update/reuse the existing rendered entity
4. if retained record does not exist:
   - create a new rendered runtime entity
   - attach/create its Three.js object
   - store retained record

After the owner finishes emitting renders:

1. iterate retained keys for that owner
2. for every retained key not emitted this frame:
   - destroy the rendered runtime entity
   - detach/remove the Three.js object from the scene graph
   - delete the retained record

## 6. Mount / Update / Unmount Contract

The reconciler should have explicit phases:

### Mount

When a retained key is first seen:

- instantiate rendered runtime entity
- attach ECS components
- create/attach Three.js object(s)
- connect it to owner/root scene graph

### Update

When a retained key is seen again:

- reuse the same runtime entity
- update ECS component values / transform / visual state
- do not recreate the underlying Three.js object unless necessary

### Unmount

When a retained key is not seen this frame:

- remove/destroy the rendered runtime entity
- remove the Three.js object from its parent
- release any retained bookkeeping

Unmount is the current likely gap.

## bitECS Integration

## What should live in bitECS

Rendered runtime entities should remain normal ECS entities when they are mounted.

That means:

- transforms
- model refs
- visibility
- tint
- interaction components
- state stores for rendered prefab instances

can stay ECS-driven exactly as today.

## What should not be forced into bitECS

The reconciliation bookkeeping itself does not need to become ECS data immediately.

Prefer runtime-side registries for:

- owner -> retained keys
- `(owner, key)` -> retained record
- current-frame emitted keys

Reason:

- this is runtime ownership bookkeeping
- not gameplay state
- easier to reason about and easier to delete/update atomically

Only move this into ECS if:

- profiling proves it matters
- or multiple runtime systems genuinely need ECS-level access to reconciliation state

## Suggested Runtime Data Structures

Initial design:

```ts
type OwnerEntity = number;
type RenderKey = string;

const retainedByOwner = new Map<OwnerEntity, Map<RenderKey, RetainedRenderRecord>>();
const emittedKeysByOwner = new Map<OwnerEntity, Set<RenderKey>>();
```

Optional:

```ts
let renderFrameId = 0;
```

This is enough to support:

- begin pass
- emit
- reconcile
- teardown

## Three.js Integration

The Three.js side should remain simple:

- each rendered runtime entity owns a root `Object3D`/`Group`
- mount attaches it to the intended parent
- unmount removes it from the parent

The reconciler should not try to diff arbitrary Three.js subtree internals.
That is already handled by:

- runtime entity/component updates
- prefab/template-driven setup

So the reconciler boundary is:

- entity lifetime and ownership
- not arbitrary object-property diffing

## Key Stability Rules

This is critical.

The reconciler is only as correct as its key rules.

We need stable keys for:

- conditional render callsites
- loop-based render callsites
- nested loop render callsites
- rendered prefabs

Practical rule:

- key = stable callsite identity + stable loop/item identity when present

What to avoid:

- raw array index only, unless the source semantics truly accept reorder instability
- frame-varying generated ids

## Failure Modes To Defend Against

The reconciler must explicitly handle:

1. Conditional disappearance

- `if (flag) render(...)`
- when `flag` becomes false, previous rendered instance must be removed

2. Loop shrinkage

- loop emits 5 items, later emits 3
- last 2 retained items must be removed

3. Key replacement

- same owner emits a different keyed child set
- replaced keys must unmount, surviving keys must update

4. Nested loop stability

- nested iteration should not leak stale descendants

5. Rendered prefab ownership

- rendered prefab instances with their own systems/events must be fully unmounted when stale

## Tests Required

## Generation / runtime regression tests

Add tests covering:

- conditional render cleanup
- loop render cleanup
- nested loop render cleanup
- rendered prefab mount/unmount stability

## Pixel Flow regression

Add or strengthen proof that:

- waiting prop disappears from drop zone after dispatch
- path-rendered entities do not persist after they stop being emitted

## Why Not Outsource This To Another Library

## React Three Fiber

Pros:

- mature reconciler
- well-tested mount/update/unmount model

Cons:

- React runtime model
- large architecture shift
- poor fit for compiler-emitted bitECS-first runtime output

Conclusion:

- good reference
- not a good drop-in solution

## ECSY / ecsy-three

Pros:

- ECS + Three reference material

Cons:

- not bitECS
- still not a drop-in retained-render solution for the current compiler backend

Conclusion:

- useful reference
- not a replacement for our reconciler

## Recommendation

Build and own the reconciliation layer in the current runtime.

Use community libraries as:

- design references
- lifecycle inspiration
- cautionary architecture comparisons

Do not switch runtime architecture just to avoid this bug.

## Implementation Sequence

1. add failing regression tests for conditional and loop cleanup
2. inspect current `__reconcileRepeatedEntity(...)` ownership flow
3. add per-owner emitted-key tracking
4. add teardown for stale keys after owner render pass
5. verify Pixel Flow drop-zone cleanup
6. verify no regressions in loop-driven `render(...)`

## Definition Of Done

This design is successfully implemented when:

1. conditional `render(...)` output disappears when its branch no longer emits
2. loop-driven `render(...)` output is removed when iteration sets shrink
3. rendered prefab instances mount/update/unmount cleanly
4. Pixel Flow no longer leaves the waiting prop visible after dispatch
5. the reconciler remains compatible with the current Three.js + bitECS architecture
