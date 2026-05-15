# Next Primitive Plan

## Goal

Choose the next language step after:

- normalized analysis / lowered statement IR
- drag lifecycle primitives
- overlap lifecycle primitives
- `enter` / `exit`
- first-class `isometric` view
- three 3D carrier/deposit/build proof templates

The current gap is no longer “can we express this family at all?”
It is now:

- **what is the smallest justified helper layer for isometric resource loops?**

## Current State

We now have three proof templates in the same family:

- `gatherDepositPrototype`
- `stockAndBuildPrototype`
- `dualSourceBuildPrototype`

They all converge on the same semantic shape:

- source-side `stock`
- worker-side `dragging`, `carried`, `capacity`
- target-side `progress`, `goal`, `complete`, `hovered`
- collect on `enter worker`
- deposit on `enter worker`
- hover clear on `exit worker`
- completion on `update`

That is enough evidence to move from “proof templates only” to a first helper proposal.

## Family

The family remains:

- **isometric carrier / deposit / build**

This direction is motivated by Whiteout-style playable ads:

- isometric camera
- worker/avatar moving on a bounded board
- collect or carry resource
- deposit into stations/build targets
- unlock or expand the board by paying progress

## What Is Already First-Class

### `isometric` view preset

This is already the correct level of first-class support:

- a **presentation/camera mode**
- not a gameplay model

It should continue to control:

- camera tilt/orbit defaults
- framing distance
- look-at defaults
- sensible board-friendly view setup

It should still **not** imply:

- pathfinding
- tile grids
- build systems
- auto-depth gameplay rules
- movement semantics

## Helper Proposal

The first helper layer should stay narrow.

Recommended first helpers:

1. `sourceZone`
2. `buildZone`

These are better than adding more primitives first because the repeated pain is not event syntax.
The repeated pain is authoring the same zone roles and state expectations over and over.

### `sourceZone`

Meaning:

- this entity is a collectable source
- it is expected to own source-like state such as `stock`
- it is expected to be a valid interaction/overlap target for the worker loop

What it should **not** imply yet:

- automatic stock decrement
- automatic worker inventory increment
- automatic resource type system
- implicit spawn/regeneration logic

So `sourceZone` should be:

- a semantic role
- not a hidden transfer engine

### `buildZone`

Meaning:

- this entity is a progress-accepting deposit target
- it is expected to own build-like state such as `progress`, `goal`, `complete`
- it is expected to act like the completion-bearing target in the loop

What it should **not** imply yet:

- automatic carried-to-progress transfer
- automatic completion rewards
- automatic reveal/unlock behavior
- automatic visual stack/progress rendering

So `buildZone` should be:

- a semantic role
- not an implicit construction system

## What Should Stay Explicit

These should remain authored logic for now:

- transfer amount / rate
- carried amount math
- stock decrement logic
- progress increment logic
- completion side effects
- visual stack placement
- worker movement/control

Those still vary enough across ads that hiding them now would be premature.

## Lowering Shape

The helper layer should follow the same discipline as the rest of the compiler:

1. authored helper
2. normalized IR role/capability
3. validation on normalized facts
4. codegen only sees lowered facts

So:

- `sourceZone` should lower into source-role facts
- `buildZone` should lower into build-role facts

But the actual transfer statements should still be explicit authored logic for now.

## Validation Value

The first value of these helpers is validation and authoring guidance, not runtime magic.

Examples of useful validation:

- `sourceZone` without source-like state is suspicious
- `buildZone` without build-like state is suspicious
- invalid overlap/interaction usage can point at the intended role

This mirrors what worked well earlier with:

- `draggable`
- `droppable`
- `goalZone`

## What We Should Not Add Yet

Do **not** add these yet:

- resource type systems
- generic inventory abstractions
- production queue helpers
- grid/pathfinding helpers
- camera-follow-with-bounds gameplay features
- implicit collection/deposit transfer primitives

Those are larger bets and have not been earned yet.

## Success Criteria

This phase is successful if:

1. the first helper layer makes carrier/build authoring clearer
2. the helper meaning is visible in validation and normalized IR
3. generators do not gain new high-level gameplay knowledge
4. transfer/completion behavior remains explicit enough to avoid hiding variation

## Immediate Next Step

The next implementation step should be:

1. add `sourceZone`
2. add `buildZone`
3. lower them into normalized 3D analysis
4. add validation around expected state shape and usage
5. leave actual transfer/completion logic explicit in templates

That is the smallest move that respects the evidence we have from the three proof templates.
