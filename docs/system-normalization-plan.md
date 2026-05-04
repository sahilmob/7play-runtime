# System Normalization Plan

## Purpose

Reduce compiler surface area by making high-level systems expand into a smaller core system set before codegen.

This keeps the DSL ergonomic without forcing the compiler to keep a bespoke JS implementation for every convenience API.

## Why This Matters

Current high-level systems like `arrow-keys-movement` and `spin` are implemented directly in the compiler.

That works, but it does not scale well:

- every new high-level API adds another compiler branch
- validation and codegen drift more easily
- low-level/core systems are not actually reused

The better design is:

1. authoring DSL
2. normalization / desugaring
3. core DSL
4. JS codegen

## Target Core System Set

The current practical core target should be:

- `set`
- `call`
- `if`
- `move`
- `rotate`
- `draw-rect`
- `set-volume`
- `sound-controller`
- `play-sound-once`
- event nodes (`onUpdate`, `onKeyPress`, `onKeyDown`, `onKeyPressRepeat`, `onTouchStart`, `onDraw`)

These are the nodes the compiler should ideally know how to emit directly.

## Systems That Should Normalize Into The Core

### Can Normalize Now

- `resume-sound`
  - `set(controller.paused, false)`
- `pause-sound`
  - `set(controller.paused, true)`
- `toggle-sound`
  - `set(controller.paused, not controller.paused)`

These are pure aliases and do not need dedicated codegen once normalization exists.

### Should Normalize Later

- `spin`
  - conceptually: `onUpdate -> rotate(by = speed * dt)`
- `constant-velocity`
  - conceptually: `onUpdate -> move(by = velocity)`
- `arrow-keys-movement`
  - conceptually: `onUpdate -> compute direction -> move(...)`

These need more infrastructure to normalize cleanly.

## What Still Blocks Full Normalization

### 1. Trigger-As-System Or Event-Factory Layer

Right now event nodes live in `events`, not in `systems`.

That means a high-level system cannot cleanly expand into:

- `onUpdate { ... }`
- `onKeyPress { ... }`

without introducing either:

- event-producing systems, or
- a separate normalization pass over entity/event trees rather than only systems

### 2. Local Temporary Values

`arrow-keys-movement` currently uses a temporary `direction` vector.

To normalize this into core systems cleanly, the language likely needs:

- a local binding / `let` facility, or
- richer mutable state conventions on entities

### 3. Better Input-Level Core Primitives

For `arrow-keys-movement`, the DSL still lacks a clean expression-level way to compose:

- `isKeyDown(left)`
- `isKeyDown(right)`
- vector construction from input state

### 4. Possible Future Statement Layer Cleanup

Longer term, this normalization work lines up with the deferred cleanup already documented in:

- [future-cleanups-plan.md](./future-cleanups-plan.md)

especially around a more explicit statement/expression architecture.

## Migration Plan

### Phase 1

Normalize pure aliases that are already expressible in the current core:

- `resume-sound`
- `pause-sound`
- `toggle-sound`

### Phase 2

Introduce a normalization pass over entity trees and events so high-level systems can emit event-backed behavior.

Status:

- implemented for entity/event tree normalization
- implemented for `spin`
- implemented for `constant-velocity`
- implemented for `arrow-keys-movement`

### Phase 3

Add any missing local/value primitives needed for movement/input presets.

Status:

- `let` implemented
- local refs implemented
- `is-key-down` implemented

### Phase 4

Migrate:

- `spin`
- `constant-velocity`
- `arrow-keys-movement`

to normalized core forms and remove their bespoke compiler branches where practical.

## Current Decision

Start normalization now for the sound-controller aliases, because they already fit the existing core model cleanly and remove real compiler duplication immediately.

After that, move `spin` and `constant-velocity` onto generated `onUpdate` events, because they already normalize cleanly into existing core systems.
