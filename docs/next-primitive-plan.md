# Next Primitive Plan

## Goal

Progress the language until it can express a convincing **Whiteout-style playable ad** without turning the generator into a gameplay-specific mess.

The working rule stays the same:

1. add the smallest justified language surface
2. lower it into normalized IR / analysis
3. validate on lowered facts
4. keep generator/runtime logic primitive and reusable

## Current State

We already have a solid first slice of the family:

- first-class `view isometric`
- drag lifecycle primitives
- overlap lifecycle primitives
- cross-entity state reads/writes
- dynamic 3D transform updates
- 3D resource-role helpers:
  - `sourceZone stock <binding>`
  - `buildZone progress <binding> goal <binding> complete <binding>`
- 3D transfer/completion helpers:
  - `collectFor worker using carried limit capacity`
  - `receiveFrom worker using carried`
  - `completeBuild`

And we now have multiple proof templates exercising that layer:

- `gatherDepositPrototype`
- `stockAndBuildPrototype`
- `dualSourceBuildPrototype`
- `twinBuildPadsPrototype`

So the current family is no longer blocked on transfer syntax or source/build semantics.

## What The Whiteout-Style Gap Actually Is

The remaining gap is not “can we move resource between zones?”
It is:

- **can we express larger board progression clearly on a phone-sized isometric view?**

Whiteout-style playables usually need all of these together:

- a board larger than the viewport
- camera framing that follows the worker but stays bounded
- activation/reveal chains after progress completes
- resource sites and build sites that become available over time
- clear mobile-readable staging of the next objective

That suggests the next work should stay in the same family, but move one layer up.

## Next Phases

### Phase 1: Camera movement that serves the board

This is the highest-value next step.

We already have `view isometric`, but it is only a static preset. Whiteout-style boards want:

- larger layouts than the initial mobile viewport
- worker movement across the board
- camera follow that keeps the worker readable
- bounds so the camera does not drift off the playable area

Recommended language surface:

- first-class camera follow for 3D config
- optional bounds or board extents

The goal is **not** a giant camera system.
The goal is a small board-friendly camera model that other 3D families can reuse.

Good direction:

- `config {`
- `  view isometric;`
- `  camera follow worker;`
- `  cameraBounds vec2(...);`
- `}`

Exact syntax can change, but the capability should be:

- follow a named entity
- clamp the look target / camera position within bounded play space

Why this is reusable:

- carrier/build loops need it
- chase / avoid / collect loops need it
- lane / board / hub loops need it

### Phase 2: Activation / unlock chains

Once the camera can support larger boards, the next repeated Whiteout-style pattern is progression:

- complete one site
- reveal or activate the next site
- open a new region
- unlock the next source/build target

Today this is expressible with raw state and `visible`, but still noisy.

The next likely helper family should therefore be **activation / unlock progression**, not more transfer helpers.

Likely semantic surface:

- activation state as explicit authored state
- helper roles or statements around:
  - reveal next
  - activate next
  - unlock when complete

But this should only come after the camera step, because a progression chain is more convincing on a board that can actually extend beyond the first screen.

### Phase 3: Resource loop polish if earned

Only after phases 1 and 2 should we revisit whether the carrier/build family needs more helper surface.

Possible future candidates:

- worker-side helper for `carried` / `capacity`
- hover/feedback helper for build targets
- staged source depletion / respawn helpers

These are lower priority than camera + progression.

## What We Should Not Do Yet

Do **not** jump to:

- pathfinding
- grids as a mandatory model
- generic inventory/resource type systems
- large automation around production chains
- backend-specific Whiteout logic in generators

Those are larger bets and the current evidence does not justify them yet.

## Immediate Next Step

The next implementation step should be:

1. add first-class 3D camera follow
2. add bounded camera movement suitable for `view isometric`
3. prove it with one larger-board Whiteout-style template
4. only then design activation/unlock helpers on top

## Success Criteria

This phase is successful if:

1. one 3D template can exceed the initial portrait viewport cleanly
2. the camera keeps the worker readable on mobile
3. the language expresses camera behavior directly instead of hardcoding it in templates
4. the next progression/unlock family becomes obvious from template repetition
