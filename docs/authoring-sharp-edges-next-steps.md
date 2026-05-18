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

## Status Snapshot

### Completed

#### State-scope validation hardening

This part is done:

- child entities are validated recursively
- `state.foo` now resolves only against the current entity's own state
- child-local `state.*` references no longer silently fall back to ancestor
  state

This closed a real validation hole exposed by the forest prototype work.

#### Two-phase declaration setup

This was not listed explicitly in the original next steps, but it turned out to
be a closely related engine hardening task and is now done.

What changed:

- entity creation and declaration-time setup are no longer interleaved
- declaration systems are collected during instantiation and emitted afterward
- spawned/repeated entity wiring is much less sensitive to sibling declaration
  order

This addressed the "worker must be declared before grove" class of failure.

### Still Open

#### Explicit collider / overlap-shape primitive

Still open.

We experimented briefly with overlap boxes, but that work was reverted. The
runtime still primarily derives overlap from model bounds.

This remains the biggest missing authored primitive.

#### Clearer owner-state-driven visual composition

Still open.

The repeated template/entity substrate is much stronger than before, but the
authoring ergonomics for:

- one entity owning logic/state
- multiple visuals projecting that state

are still awkward enough to produce mistakes when restructuring entities.

#### Runtime/debug instrumentation

Still open.

We still do not have dedicated debug support like:

- overlap visualization
- collider visualization
- per-entity labels/ids
- quick state inspection

Those would still be valuable for prototype iteration.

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

This is now the highest-priority remaining follow-up.

### 2. Add a clearer "render visual driven by owner state" pattern

Validation hardening is done, so the next ergonomics problem is composition.

We need an ergonomic way to say:

- this entity owns the state
- these visuals are just render projections of that state

without forcing child entity restructuring.

That should be solved by improving repeated render / template render ergonomics,
not by adding high-level family helpers again.

### 3. Add lightweight runtime debug instrumentation

Useful debug tools would be:

- optional overlap visualization
- optional collider visualization
- per-entity labels / ids in debug mode
- quick inspection of state values for hovered/selected entities

This is not a production primitive, but it would dramatically reduce iteration
time while pressure-testing the language.

### 4. Continue tightening validation around suspicious composition patterns

The main local-state bug is fixed, but there is still room for better warnings.

Good options:

- clearer diagnostics around child/parent state assumptions
- warnings for suspicious restructures where stateful visuals are moved into
  children without explicit cross-entity references
- warnings where authored structure strongly suggests state inheritance, but the
  runtime semantics are separate entity ownership

This is an ergonomics improvement, not a major runtime redesign.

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
2. Better owner-driven visual composition ergonomics
3. Debug visualization/instrumentation
4. Additional suspicious-composition validation warnings
