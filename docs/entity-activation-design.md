# Entity Activation Design

## Current State

Activation is implemented as a runtime/ECS participation concept.

Current helpers:

- `destroy(entity)`
- `deactivate(entity)`
- `activate(entity)`

Current lifecycle split:

- `alive`: existence
- `active`: gameplay participation
- `visible`: rendering

This split is implemented in runtime behavior now.

## Current Semantics

### `destroy(entity)`

- removes the entity completely
- stops updates
- removes query participation
- removes interaction participation
- tears down runtime ownership

### `deactivate(entity)`

- keeps the entity and its state alive
- excludes it from default gameplay participation
- stops normal updates
- excludes it from overlap/raycast/input participation
- does not automatically hide it

An inactive entity may still remain visible.

### `activate(entity)`

- restores default gameplay participation

### `visible = false`

- hides rendering
- does not imply destroy
- does not imply inactive

## Participation Rules

Current default participation rules are:

- update: `active`
- overlap/collision: `active && visible`
- raycast: `active && visible`
- touch/drag/input: `active && visible`

This is the current intended model and should be treated as the stable default.

Important rules:

- inactive does not automatically make an entity hidden
- hidden does not automatically make an entity inactive

## Why This Exists

Templates should not need ad hoc gameplay flags like:

- `alive`
- `removed`
- `queryable`

just to control runtime participation.

Activation exists to represent:

- still exists
- but should not currently participate

That is the core concept it should continue to own.

## Runtime Contract

Inactive entities are excluded from:

- update execution
- overlap/collision
- touch/drag/input
- raycast

Inactive entities still retain:

- entity identity
- stored state
- collection membership / ordering
- visibility if authors want them shown
- ability to be reactivated later

## Pixel Flow Status

Activation is implemented, but Pixel Flow is not yet the full proof case this doc originally assumed.

What is true today:

- activation exists in the runtime
- participation rules are wired
- raycast and other runtime systems respect activation

What is not yet true in Pixel Flow:

- board cells are not currently using `deactivate(...)` as the main hit behavior

Current Pixel Flow hit behavior is:

- hit cell -> `destroy(...)`

That is a valid current prototype choice because the board is using hit-cell removal rather than a persistent inactive-slot visual model.

So the honest current status is:

- activation is implemented
- activation is not yet strongly proven by Pixel Flow’s board-cell lifecycle

## Where Activation Is Actually Strong Today

Activation is already useful and valid for:

- entities that should remain visible but frozen
- future dead-slot / hole / cracked-tile models
- persistent world markers or disabled interactables

But we should not pretend the current Pixel Flow template already proves that richer model.

## Relationship To Destroy

Use:

- `destroy(...)` when the entity is terminal and should be removed
- `deactivate(...)` when the entity should persist but stop participating

That remains the core lifecycle split:

- alive
- active
- inactive
- destroyed

with `visible` orthogonal to participation.

## What Remains To Prove

The remaining meaningful proof case is:

- one real template where an entity should remain visible or stateful
- but stop participating through `deactivate(...)`

That could be:

- a board slot / hole model
- a disabled obstacle
- a persistent marker that becomes non-interactive

Until then, activation is implemented and architecturally sound, but not yet as richly proven as destruction.

## Definition Of Done

Activation is done enough as a first rollout when:

1. `activate(...)` and `deactivate(...)` exist
2. inactive is enforced as runtime/ECS participation state
3. inactive entities are excluded from raycast/query/input/update participation
4. visibility remains separate from activation
5. inactive entities may remain visible

Current status:

- all of the above are already true

What is not done is broader gameplay proof, not the primitive rollout itself.
