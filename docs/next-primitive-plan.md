# Next Primitive Plan

## Goal

Continue evolving the TS-native DSL by extracting primitives from real prototype pressure, without drifting back into:

- family-specific helpers
- object-literal control-flow mini-grammars
- old `spawns` / `visuals` style surfaces

The rule now is:

1. keep JS/TS syntax for control flow and local composition
2. add helpers only for real reusable domain semantics
3. validate and lower those helpers through the existing TS frontend
4. prove each primitive on multiple prototype needs before expanding it

## Current Pixel View Pressure

`pixelFlowPrototype` is useful because it is stressing the language in a different way than Whiteout:

- board-like layout instead of freeform world traversal
- repeated slot rendering
- repeated token definitions with mostly shared logic
- path/queue progression
- variant dispatch by color / goal / slot kind

The important correction is:

- Pixel View should read like a **board game**
- not an isometric scene
- not a pseudo-3D traversal game

So the prototype should remain:

- `threejs` runtime-backed
- top-down / planar in presentation
- board-slot oriented in gameplay

## What We Already Decided

These are no longer open questions:

- use native TS control flow inside systems/events
- use `render(...)` plus loops instead of a dedicated repeated-render authoring surface
- retire `visuals` for the current DSL
- do not port `spawns`
- use layout helpers instead of a spawn section
  - `ringPositions(...)`
  - `gridPositions(...)`

## What Pixel View Is Actually Asking For

The remaining pressure points are mostly about **data-driven board authoring**, not mechanic-specific helpers.

### 1. Authored data collections

We currently hardcode repeated board definitions in host TS strings while generating the template.

The language pressure is really:

- arrays / records as first-class authored data
- iterate over them inside systems

This is more valuable than another family helper because it also helps:

- repeated props
- repeated conveyor slots
- repeated board groups
- repeated HUD/layout elements

### 2. Cleaner board layout data

`gridPositions(...)` already helps, but Pixel View wants more readable author intent for:

- slot lists
- lane paths
- board anchors / regions

The next step should still stay helper-sized and data-sized, not become a board mini-language.

### 3. Variant readability

The current goal/color dispatch is still too index-heavy.

The real language pressure is:

- symbolic variants
- at minimum, cleaner authored constants / tags
- later maybe enums if they prove broadly useful

### 4. Path traversal

Conveyor logic is still explicit.

That suggests eventual pressure for:

- authored path arrays
- reusable traversal logic

But this should come after better authored data, not before.

## Recommended Primitive Order

1. authored arrays / records in the DSL
2. smoother iteration over authored data with normal TS loops
3. better symbolic variant handling
4. path data / traversal helpers only if still justified

## What We Should Not Add Yet

Do not introduce:

- `pixelBoard(...)`
- `conveyor(...)`
- `propRack(...)`
- family-specific queue helpers
- family-specific perimeter helpers

Those might feel convenient for one prototype, but they are too narrow to be good language primitives yet.

## Success Criteria

This phase is successful if:

1. Pixel View stays expressible as a board-game prototype in the current TS-native model
2. new primitives improve data-driven authoring, not special-case mechanics
3. the next helpers are reusable outside Pixel View
4. the runtime continues consuming lowered semantics rather than bespoke family surfaces
