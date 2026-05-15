# Next Primitive Plan

## Goal

Choose the next language step after:

- normalized analysis / lowered statement IR
- drag lifecycle primitives
- overlap lifecycle primitives
- drag/drop helper consolidation

The next gap is no longer direct-manipulation infrastructure.
It is **3D board-style presentation and resource-loop authoring**.

## Next Direction

The next family should be:

- **isometric carrier / deposit / build**

This direction is motivated by Whiteout-style playable ads:

- isometric camera
- worker/avatar moving on a bounded board
- collect or carry resource
- deposit into stations/build targets
- unlock or expand the board by paying progress

## Order

The next steps should happen in this order:

1. make **isometric view** first-class
2. build the first **3D carrier/deposit/build** proof template
3. use the **current primitive/state model first**
4. only then decide whether this family needs new helpers or primitives

That order matters because the board-style template wants correct framing immediately.
If we skip the view preset, we will hardcode camera assumptions inside templates or runtimes again.

## What Should Become First-Class

### `isometric` view preset

This should be first-class as a **presentation/camera mode**, not as a gameplay system.

Good scope:

- `view isometric`
- or `camera isometric`

What it should control:

- camera tilt/orbit defaults
- framing distance
- look-at defaults
- sensible board-friendly view setup

What it should **not** imply yet:

- pathfinding
- tile grids
- build systems
- auto-depth gameplay rules
- movement semantics

So the language should treat isometric as:

- a first-class **view preset**
- not a first-class **gameplay model**

## Family Shape

The first proof should target this loop:

1. worker enters source area
2. worker gains carried resource
3. worker enters deposit/build area
4. carried amount is reduced
5. target progress increases
6. reaching goal reveals/unlocks something

This is a better fit for the ad family than swipe, hold, or another drag/drop refinement.

## Primitive Strategy

The first template should try to use the current surface:

- `touchStart`
- `dragStart`
- `dragMove`
- `dragEnd`
- `enter`
- `exit`
- `update`
- `overlaps(...)`
- cross-entity state
- `visible`
- `destroy()`

That means:

- **do not add new primitives first**
- prove the family with current language features
- add new surface only if the first proof exposes real friction

## State Model

For the first proof, state should carry most of the semantics.

Worker-like entity:

- `scalar carried 0`
- maybe `scalar capacity ...`
- maybe `boolean active ...`

Station/zone-like entity:

- `scalar progress 0`
- `scalar goal ...`
- `boolean complete false`
- `boolean active true`

This keeps the language model clean:

- state remains state
- backend storage can still lower it efficiently

## First Proof Template

The first proof template should be:

- **3D / gather-and-deposit**

Recommended shape:

- one worker/avatar
- one source zone
- one deposit/build zone
- visible carried stack or simple progress representation
- deposit completion reveals a next object or clears an obstacle

Keep it intentionally small:

- no pathfinding
- no real production queue
- no multiple resource types
- no new helper family yet

## Success Criteria

This phase is successful if:

1. `isometric` view can be authored without hardcoded template camera hacks
2. a Whiteout-style 3D proof template is possible with the current primitive/state model
3. the template reveals any missing abstraction clearly
4. we avoid inventing a new helper family before the first proof earns it

## Decision Gate After The First Proof

Only after the first isometric carrier/deposit/build prototype should we decide whether to add:

- source/deposit/build helpers
- transfer lifecycle primitives
- board/grid helpers

The threshold is the same as before:

- repeated
- semantically stable
- error-prone

If the first proof is expressive enough, the next step may be just a second template.
If it is too awkward, then we add the smallest justified abstraction.
