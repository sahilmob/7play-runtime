# Entity Activation Design

## Scope

Introduce activation as a runtime/ECS participation concept.

This gives authors two distinct lifecycle tools:

- `destroy(entity)` for complete removal
- `deactivate(entity)` / `activate(entity)` for persistent but non-participating entities

This is not a visual flag. It is a gameplay/runtime participation concept.

The lifecycle model should be split explicitly into:

- `alive`: existence
- `active`: gameplay participation
- `visible`: rendering

## Target Semantics

### `destroy(entity)`

- remove completely
- stop updates
- remove from queries
- remove from interactions
- remove from render ownership
- not alive
- not active
- not visible

### `deactivate(entity)`

- keep entity and state alive
- exclude entity from gameplay participation by default
- stop normal updates
- exclude from overlap/collision/raycast participation
- exclude from input participation
- do not automatically hide

An inactive entity may still remain visible.

### `activate(entity)`

- restore default gameplay participation

### `visible = false`

- hide rendering
- keep entity alive
- does not imply destroy
- does not imply inactive

## Why This Exists

We should not force templates to invent ad hoc state fields like:

- `alive`
- `removed`
- `hidden`

just to control query participation.

The runtime needs a real concept for:

- still exists
- but should not participate

This is especially important for:

- raycast participation
- overlap/collision participation
- default gameplay query behavior
- persistent board slots/cells that remain logically present

We should not overload:

- `visible`
- template-specific `alive`

to mean gameplay participation.

## ECS / Runtime Contract

Activation must be treated as an ECS/runtime participation rule.

Inactive entities should be excluded from:

- raycast results
- overlap/collision participation
- touch/drag/input participation
- default gameplay queries
- normal update execution

Inactive entities should still retain:

- entity identity
- stored state
- collection ordering / references
- ability to be reactivated later
- visibility if authors want them to remain shown

## Visibility Interaction

`visible` should remain a rendering concept.

It should also continue to gate default spatial/input behavior, so the default participation checks become:

- update: `active`
- overlap/collision: `active && visible`
- raycast: `active && visible`
- touch/drag/input: `active && visible`

This keeps invisible objects from participating in default player-facing interaction.

Important rule:

- `inactive` does not automatically make an entity hidden
- `hidden` does not automatically make an entity inactive

## Pixel Flow Proof Case

Pixel Flow cells are the main proof case.

Desired behavior:

- cell remains part of the board model
- cell can still carry state for hole/empty/cracked visuals
- cell is excluded from raycast and gameplay participation once cleared
- cell may remain visible after deactivation if the template wants a hole/empty visual

That means Pixel Flow should not need a template-specific `alive means queryable` convention.

Instead:

- clear cell -> deactivate cell
- board model remains stable
- gameplay queries skip it automatically

## Authoring Surface

Recommended helpers:

```ts
deactivate(self);
activate(self);
```

and:

```ts
deactivate(world.someEntity);
activate(world.someEntity);
```

No direct raw participation flag should be exposed first.

## Runtime Implementation Plan

### Step 1. Add activation state to runtime

- add a runtime/ECS participation flag or component
- define active as default
- define inactive as excluded from default participation

### Step 2. Wire helper lowering

- add `deactivate(...)`
- add `activate(...)`
- lower to runtime helper calls

### Step 3. Apply to runtime systems

Inactive entities must be skipped by:

- update scheduling
- overlap/collision by default
- touch/drag/input by default
- raycast participation by default

Visibility rules must also remain correct:

- hidden objects do not render
- hidden objects do not participate in default overlap/raycast/input
- inactive objects may still render

### Step 4. Add tests

Cover:

- inactive entities stop updating
- inactive entities do not overlap
- inactive entities do not receive drag/touch
- inactive entities are excluded from raycast
- activation restores participation
- destroy still fully removes

## Relationship To Destroy

Use:

- `destroy(...)` when the entity is terminal and should be removed
- `deactivate(...)` when the entity should persist but stop participating

This is the core lifecycle split:

- alive
- active
- inactive
- destroyed

with `visible` orthogonal to participation.

## Definition Of Done

Done when:

1. `activate(...)` and `deactivate(...)` exist
2. inactive is enforced as runtime/ECS participation state
3. inactive entities are excluded from raycast/query/input/update participation
4. visibility remains separate from activation
5. inactive entities may remain visible
6. Pixel Flow can stop using template-specific `alive means queryable` logic
7. destroy and inactive are both proven in real templates
