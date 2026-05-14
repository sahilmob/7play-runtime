# Next Primitive Plan

## Goal

Choose the next primitive **after** `visible` and `time` using the composability and template-driven validation rules.

This document should answer:

- what should come next
- why it belongs at the primitive layer
- how it composes with current language abilities
- what template(s) should prove its value

## Current Checkpoint

The last completed primitives were:

- `visible`
- `time`

Together they already prove:

- cross-family value
- 2D/3D relevance
- direct composition with `state`
- real template payoff in:
  - 3D tap/collect
  - 3D timed reveal

So the next primitive should extend the lifecycle model rather than repeat presentation or timing.

## Recommendation

The next primitive should be:

- **`destroy()`**

This should come before:

- drag / drop
- overlap / zone triggers
- higher-level timing helpers like `delay` or `countdown`

## Classification

- `Primitive`

Why:

- it expresses a broadly reusable lifecycle completion capability
- it is not tied to one playable-ad family only
- many interaction families need irreversible removal after success, failure, or transition
- helpers like `collectible`, `consumable`, `replaceWith`, and timed cleanup can all build on it later

## Composition

`destroy()` should compose directly with:

- `state`
- `if`
- `touchStart`
- `time`
- `visible`
- sound and motion feedback

Typical composition shapes:

```txt
events [
  collectTap touchStart {
    if !state.collected {
      set state.collected true;
      playSoundOnce collect;
      entity reward.destroy();
    };
  };
];
```

```txt
events [
  cleanup update {
    if time > 3 {
      entity prompt.destroy();
    };
  };
];
```

This is important because:

- it proves `destroy()` is not just a more final `visible false`
- it gives authored logic a real end-of-life primitive
- it composes cleanly with the new timing and visibility layers

## Lowering

`destroy()` should be introduced as a primitive, not as a helper first.

The first surface should lower directly to backend/runtime lifecycle completion:

- 2D / Kaplay:
  - destroy/remove the target game object
- 3D / PlayCanvas:
  - remove/destroy the target entity from the scene hierarchy

That means:

- no hidden replacement behavior
- no automatic score/state changes
- no implicit fade-out
- just lifecycle finalization

The important rule is:

- backend mappings may differ internally
- authored semantics should stay shared:
  - after `destroy()`, the entity should be considered gone

## Modifiers

First slice:

- no dedicated modifier surface

Examples:

- `entity coin.destroy()`
- `if time > 2 { entity coin.destroy() }`

Likely later modifier/helper directions:

- `destroy after 1`
- `destroy when expr`
- `replace entityA with entityB`

But those should come later if repeated templates justify them.

## Template Impact

This primitive is justified because it improves multiple realistic playable-ad families.

### Primary impacted template

- `3d / tapCollectPrototype`

Expected improvement:

- after collection, the collectible can actually be removed from the scene
- the authored interaction becomes lifecycle-truthful, not only visibility-truthful

Why this matters:

- proves `destroy()` improves a real existing acceptance template
- differentiates final removal from reversible visibility

### Secondary impacted template

- future `3d / reveal-transform`

Expected use:

- remove the cover/before object permanently after reveal
- optionally leave only the transformed result in the scene

Why this matters:

- proves `destroy()` is not just for collect ads
- validates it for transformation-oriented flows too

### Tertiary impacted template

- future `2d / lane-runner beat`

Expected use:

- remove collected items or expired obstacles
- clean up transient prompts or reward entities

Why this matters:

- proves `destroy()` is cross-dimensional
- supports motion-heavy ad families too

## Non-Redundancy

`destroy()` deserves to exist because it is not just:

- an alias for `visible false`
- a collect-specific helper
- a backend-exposed command with no DSL value

It is a reusable lifecycle primitive that helps across:

- collect loops
- reveal/transform flows
- timed cleanup
- transient prompt removal
- replacement and spawn/remove loops later

`visible false` is reversible.

`destroy()` is final.

That distinction matters semantically and architecturally.

## Why `destroy()` Now

`destroy()` should come next because:

- `visible` already covers reversible presentation state
- `time` already covers temporal gating
- the missing piece is irreversible lifecycle completion

This creates a clean primitive trio:

1. `visible`
2. `time`
3. `destroy()`

That trio supports:

- show / hide
- wait / gate
- remove / complete

This is a stronger foundation for helpers than jumping directly to drag or overlap.

## Proposed First Surface

The first `destroy()` slice should stay narrow:

- statement call only

Recommended authored form:

```txt
entity coin.destroy()
```

Why this surface:

- already aligned with the explicit statement-call DSL style
- easy to read
- already conceptually present in 2D call-target syntax
- avoids introducing a separate statement keyword

Do **not** add in the first slice:

- `destroy self`
- `destroy root`
- replacement helpers
- delayed destroy helpers

Keep the first contract small.

## Validation Scope

First-pass validation should ensure:

- `destroy()` is only allowed on entity call targets
- the target entity exists
- no arguments are accepted
- use after destroy is not over-modeled statically in the first slice

No advanced flow analysis should be added in the first pass.

## Test Scope

### 2D tests

- parse `entity coin.destroy()`
- validate illegal `entity coin.destroy(1)`
- generate correct Kaplay destruction code

### 3D tests

- parse `entity coin.destroy()`
- validate illegal `entity coin.destroy(1)`
- generate correct PlayCanvas destruction/removal code

### Acceptance/template checks

Update at least one real template to prove:

- the object is actually removed after success

Recommended first proof:

- extend `3d / tapCollectPrototype`

## Implementation Phases

### Phase 1. Confirm shared call contract

Use the existing statement-call surface:

- `entity <ref>.destroy()`

No new high-level syntax should be added.

### Phase 2. Semantics and validation

- make `destroy` an allowed entity statement-call method in both families
- ensure argument contract is empty

### Phase 3. Backend lowering

- Kaplay:
  - lower to the runtime destroy/remove behavior
- PlayCanvas:
  - lower to entity removal/destruction behavior

### Phase 4. Template proof

- update one real acceptance template
- verify the result is cleaner than `visible false` when final removal is intended

## Success Criteria

`destroy()` should be considered successful only if it:

1. improves at least one realistic acceptance template
2. clearly generalizes to multiple playable-ad families
3. composes cleanly with `state`, `if`, `time`, and `visible`
4. establishes a meaningful distinction from reversible visibility
