# FSM Design

## Goal

FSM should be the main author-facing behavior framework for:

- states
- events
- transitions
- lifecycle hooks
- behavior policy

without pushing authors into:

- flag soup
- scattered explicit control flow
- hidden priority systems

## Relationship To The Runtime

The intended stack is:

1. ECS-backed gameplay state
2. FSM-driven behavior policy
3. reactive signals / streams / collections
4. persistent capabilities
5. `onUpdate` for continuous logic
6. dev-only low-level validation where needed

FSM is central for behavior policy, but not the whole reactive model.

## Migration Stance

Hard rules:

- no backwards compatibility
- no wrappers or shims
- no dual behavior paths
- no legacy control flow left alive once replaced

## Current Implemented Surface

Current surface:

- `fsm`
- `onStart`
- `onUpdate`
- `fsm.onEnter`
- `fsm.onExit`
- `fsm.onUpdate`
- `transition(...)`
- `sendState(...)`
- `sendStateSync(...)`
- `matchesState(...)`
- `currentState(...)`
- `stateChanges(...)`

Discrete input/runtime reactivity should now be expressed through:

- subscriptions
- `fromEvent(...)`
- `overlapChanges(...)`
- `stateChanges(...)`

## Storage Direction

Current implementation:

- FSM current state lives in ECS-backed component storage
- FSM context fields live in ECS-backed component storage
- FSM instances live in a runtime registry as execution machinery
- FSM current-state changes are exposed through the reactive layer from that canonical store
- runtime FSM instances stay execution machinery/cache only

## Capability Control Model

FSM should control long-lived behavior through persistent capabilities.

Current examples:

- drag
- path follow
- controller

Preferred pattern:

- data declares the capability
- runtime instantiates the long-lived backing object
- FSM lifecycle and helpers control it

## Transition Direction

Local FSM events should prefer:

- `transition("EVENT")`
- `transition("EVENT", { ...payload })`

Explicit targeted signaling should still use:

- `sendState(target, "EVENT")`
- `sendState(target, "EVENT", { ...payload })`
- `sendStateSync(target, "EVENT")`
- `sendStateSync(target, "EVENT", { ...payload })`

## Execution Model

FSM event timing is intentionally opinionated:

- `transition(...)` is immediate and local to `self`
- `sendState(...)` is deferred for cross-entity coordination
- `sendStateSync(...)` is the explicit immediate cross-entity escape hatch

The practical rule is:

- update your own FSM state immediately
- publish cross-entity coordination through deferred events by default
- opt into `sendStateSync(...)` only when exact same-phase ordering is truly required

Deferred remote events are queue-backed and flushed in batches:

- a queued remote event does not run in the same authored call stack
- events queued while a flush is already running wait for the next flush
- sibling ordering should therefore stop mattering for normal cross-entity coordination

This exists to prevent authors from accidentally depending on synchronous
cross-entity reactive cascades.
