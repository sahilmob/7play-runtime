# Authoring Sharp Edges: Next Steps

## Context

Recent work on the `forestRingPrototype` exposed a few places where the current
authoring model is more fragile than it should be.

The core direction still looks right:

- ECS-backed entities and state
- `repeat` as the core loop primitive
- repeated template rendering backed by real entities
- `spawn` and repeated instancing sharing the same substrate

But authoring still has some sharp edges where correct-looking code can quietly
mean the wrong thing.

## Main Problems Exposed

### 1. Overlap is inferred from model geometry

Right now overlap/contact behavior is still derived from rendered model bounds.
That creates several problems:

- visual shape and gameplay contact shape are implicitly coupled
- tall or irregular assets produce misleading contact behavior
- hidden geometry hacks become tempting
- repeated instances can accidentally overlap neighboring contact footprints

This is the biggest missing primitive.

### 2. State scope is not obvious enough in composition

`state.foo` always means "the current entity's local state", but that is easy to
forget when restructuring an entity visually.

This makes patterns like:

- moving visuals into a child
- splitting logic owner vs render owner
- mixing render templates and child entities

more error-prone than they should be.

### 3. Visual composition vs logic ownership is awkward

There is a real authoring need for:

- one entity owning state and behavior
- multiple visuals driven by that state

The current surface can express that, but it is still awkward enough that it is
easy to make mistakes by changing entity structure instead of render structure.

### 4. Runtime/debug feedback is weak

When something goes wrong, it is not obvious whether the failure is:

- overlap never firing
- state changing on the wrong instance
- visibility not updating
- render composition attached to the wrong owner

That slows debugging and encourages speculative fixes.

## Recommended Next Steps

### 1. Add an explicit collider / overlap-shape primitive

This should replace reliance on hidden render geometry for contact.

Goals:

- authored contact shape is explicit
- overlap can be tuned independently from visuals
- repeated instances do not accidentally borrow neighboring model bounds

Likely minimal surface:

- box collider / overlap box
- maybe circle/cylinder later
- optional "ignore render bounds, use collider only"

This is the highest-priority follow-up.

### 2. Strengthen validation around state scope

We should make entity-local state boundaries much more obvious.

Good options:

- better diagnostics when a child references `state.foo` but does not own `foo`
- clearer validation around child/parent state assumptions
- possibly warnings for suspicious restructures where stateful visuals are moved
  into children without explicit cross-entity references

This is mostly a validation/ergonomics improvement, not a runtime redesign.

### 3. Add a clearer "render visual driven by owner state" pattern

We need an ergonomic way to say:

- this entity owns the state
- these visuals are just render projections of that state

without forcing child entity restructuring.

That could be expressed by improving repeated render / template render ergonomics,
not by adding high-level family helpers again.

### 4. Add lightweight runtime debug instrumentation

Useful debug tools would be:

- optional overlap visualization
- optional collider visualization
- per-entity labels / ids in debug mode
- quick inspection of state values for hovered/selected entities

This is not a production primitive, but it would dramatically reduce iteration
time while pressure-testing the language.

## Non-Goals

These issues do **not** imply that we should reintroduce Whiteout-specific
helpers.

The right response is:

- better primitives
- better validation
- better composition ergonomics

not more family-shaped APIs.

## Priority Order

1. Explicit collider / overlap primitive
2. State-scope validation improvements
3. Better owner-driven visual composition ergonomics
4. Debug visualization/instrumentation
