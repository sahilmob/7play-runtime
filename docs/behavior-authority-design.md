# EC-FSM Behavior Design

## Goal

Give authors a disciplined and predictable way to define behavior without pushing them into:

- scattered flag checks
- implicit last-writer-wins transform bugs
- template-local workaround logic
- hidden runtime priorities

The model should:

- keep author policy flexible
- keep runtime correctness strong during development
- avoid turning transform ownership into a permanent rigid subsystem

## Migration Stance

This design should be implemented with aggressive cleanup.

Hard rules:

- no backwards compatibility
- no legacy wrappers or shims
- no dual behavior models
- no “temporary” parallel control paths

If a behavior moves under FSM-driven lifecycle, the old ad hoc control-flow path should be deleted.

## Final Direction

The runtime should move to an EC-FSM architecture:

1. entity/component-backed gameplay state
2. FSM-driven behavior policy
3. persistent capabilities
4. `onUpdate` for continuous logic
5. dev-only runtime validation for illegal low-level conflicts

Not:

1. helpers fighting over transform state
2. a permanent global authority/priority framework

## Core Principle

Behavior policy should belong to authors.

Low-level conflict detection should belong to the runtime.

That means:

- authors decide what behaviors are allowed
- authors decide when state transitions happen
- authors decide whether one behavior interrupts another
- runtime does not silently choose winners
- runtime only validates when authored policy accidentally produces an illegal low-level conflict

## Surface Model

The author-facing behavior surface should be:

- `state`
  - ECS-backed gameplay/domain state
- `events`
  - discrete user/runtime events only
- `fsm`
  - behavior states, transitions, lifecycle hooks
- `onUpdate`
  - continuous per-frame logic

Hard rules:

- `events` should not contain `onUpdate`
- `systems` should be renamed to `onUpdate`
- `events` should remain for discrete runtime events such as:
  - `touchStart`
  - `dragStart`
  - `dragMove`
  - `dragEnd`
  - `enter`
  - `exit`

This gives one clear separation:

- discrete reaction logic -> `events`
- behavior/mode logic -> `fsm`
- continuous logic -> `onUpdate`

## Layer Model

### 1. Authored State

This remains the source of gameplay truth.

Examples:

- score
- timer
- inventory
- occupied / collected / depleted
- authored progress/context

ECS/component stores remain the source of truth for gameplay and resolved render state.

### 2. Persistent Capabilities

These are long-lived runtime behaviors with stable identity.

Examples:

- path follow
- drag
- controller
- sound controller
- tween
- animation player
- physics body

Capabilities may keep internal runtime state, but should not become a second general gameplay store.

Persistent capabilities should be author-declared as data and runtime-instantiated from that data.

Authors should then interact with those long-lived capability instances through helpers.

That is the same model we want for:

- path following
- sound
- tweening
- future animation players

Not:

- long-lived behavior hidden in a broad `systems` bucket
- manual controller construction inside update logic

The general rule should be:

- capability declaration/config lives in component-style data
- runtime creates the long-lived controller instance
- `events`, `fsm`, and `update` call helpers to interact with it

### Capability Pattern

Preferred pattern:

1. declare capability data
2. let runtime instantiate the backing controller
3. control it through helpers

Examples:

- `pathFollow`
  - declared as component data
  - controlled by helpers like `startPath(...)` / `stopPath(...)`

- sound
  - should move toward declared sound mappings on the entity
  - lowered to long-lived sound controllers
  - controlled by helpers like:
    - `play(...)`
    - `stop(...)`
    - `pause(...)`
    - `resume(...)`
    - `setVolume(...)`

For sound-like capabilities, declaration data should be allowed to carry lifecycle defaults such as:

- `autoplay`
- `loop`
- `paused`
- `volume`

So music/background playback can start automatically from data, while still remaining helper-controllable later.

### 3. FSM-Driven Behavior Policy

FSM should become the main author-facing behavior framework.

Authors should define:

- states
- transitions
- event handling
- lifecycle hooks
- behavior-specific rules

This replaces large amounts of explicit flag-driven control flow with a structured behavior model.

### FSM Storage Direction

The current first implementation may keep FSM instances in a runtime registry.

That is acceptable as a bootstrap step, but it is not the preferred end-state.

Preferred direction:

- FSM current state should be ECS-backed
- runtime FSM instances should become execution machinery/cache only

That keeps the single-source-of-truth rule intact:

- ECS/component stores hold authored/runtime truth
- runtime FSM instance holds transient dispatch/lifecycle machinery

At minimum, the target design should make the current FSM state ECS-backed.

FSM-local context can be decided more gradually:

- public/important context should move toward ECS-backed storage
- purely transient execution details can remain runtime-only

### 4. onUpdate

`onUpdate` is the place for continuous per-frame logic.

It should be used for:

- polling
- timers
- HUD syncing
- continuous sensing/raycast checks
- procedural logic that is not a discrete event or a state transition

It should not be a broad behavior-orchestration bucket.

That orchestration should move into FSM lifecycle instead.

It should also not be repurposed as the place where authors construct or own long-lived controllers manually.

## Current Implementation Status

The first concrete EC-FSM transform proof is now in place.

Implemented in Pixel Flow:

- prop FSM
  - `atHome`
  - `dragging`
  - `inDropZone`
  - `onBelt`
  - `depleted`
- belt plate FSM
  - `parked`
  - `carrying`
- rack FSM
  - `idle`
  - `dispatching`

So the main gameplay handoff path is now FSM-driven across:

- prop lifecycle
- plate lifecycle
- rack dispatch lifecycle

That means this document is no longer only aspirational in the transform domain.
It is describing the direction that the current Pixel Flow flow is already following.

### 5. Dev-Only Runtime Conflict Validation

The runtime should validate low-level behavioral consequences during development.

It should not become the primary behavior policy system.

Its job is narrow:

- detect illegal simultaneous transform writers
- fail loudly in development
- be stripped from production builds

This is now implemented as:

- a shared internal transform write path
- optional dev-only conflict checks injected into generated bundles
- no permanent author-facing authority/priority model

The cleanup goal is to keep this as a build/runtime implementation detail only.

## Why FSM First

The real problem we want to solve is not “how do we rank transform owners?”

It is:

- how do authors define behavior transitions cleanly?
- how do authors avoid flag soup?
- how do we keep behavior logic flexible without producing silent transform conflicts?

FSM addresses the policy problem directly.

Examples of explicit states:

- `atHome`
- `dragging`
- `inDropZone`
- `onBelt`
- `depleted`

This is cleaner than scattering checks like:

- `if dragging`
- `if onBelt`
- `if not active`
- `if overDropZone`

across multiple update blocks and events.

## FSM Authoring Direction

FSM should become the disciplined author-facing framework for behavior.

First supported pieces:

- `initial`
- `states`
- event-driven transitions
- `matchesState(...)`
- `sendState(...)`

Next lifecycle surface:

- `onEnter`
- `onExit`
- `fsm.onUpdate`
- optional guarded transitions

## Current Cleanup Status

The old authority model has now been reduced substantially.

Done:

- persistent authority/owner semantics removed from the main source tree
- transform runtime rewritten around staged frame-local writes
- old authority runtime file deleted
- old authority regression replaced with transform-write validation tests
- dev-only transform conflict checking injected only in development builds

What remains is not a parallel architecture.

What remains is only:

- a shared low-level transform write path
- a dev-only transform conflict validator
- regression coverage for dynamic transform conflicts

## Remaining Future Domains

The architecture is settled for transform-first proof cases.

What still needs future application work is:

- sound capability design
- tween/animation capability design
- physics integration under the same EC-FSM model
- any future explicit blendable channels, if real product cases require them

Those lifecycle hooks should be the place where authors:

- activate/deactivate capabilities
- start/stop path follow
- accept or reject interaction
- trigger authored state changes

## Example Policy

Consider a prop in Pixel Flow.

States:

- `atHome`
- `dragging`
- `inDropZone`
- `onBelt`
- `depleted`

Author policy can say:

- drag start is rejected while `onBelt`
- drag start is allowed while `atHome`
- drop into zone transitions from `dragging` to `inDropZone`
- dispatch transitions from `inDropZone` to `onBelt`
- completion transitions from `onBelt` to `atHome`

This keeps policy with the author.

The runtime should not decide that “drag always beats path follow” through a hidden priority rule.

## Continuous Logic

We still need a continuous logic hook.

That hook should be called `onUpdate`, not `systems`.

Reason:

- `systems` is too broad and too ECS-loaded
- `onUpdate` says exactly what the construct is
- once FSM is central, `systems` no longer describes the role accurately

So the long-term authored model should be:

- `events`
- `fsm`
- `onUpdate`

not:

- `events`
- `systems`
- ad hoc flags

## Lifecycle Methods

The FSM lifecycle surface should support:

- `onEnter`
- `onExit`
- `fsm.onUpdate`

These hooks should let authors manipulate capabilities and resolved behavior surfaces in a disciplined way.

Examples:

- `onEnter("dragging")`
  - enable drag behavior
  - stop path follow if that transition is author-approved

- `onEnter("onBelt")`
  - start path follow

- `onExit("onBelt")`
  - stop path follow

- `fsm.onUpdate("onBelt")`
  - run behavior-local continuous logic such as belt hit checks or one-shot sound triggers while the prop is on the belt

- `onEnter("atHome")`
  - enable home/manual placement behavior

This is the right place for behavior orchestration.

## Runtime Conflict Validation

### What It Is

A development-only runtime validator for illegal low-level behavior conflicts.

### What It Is Not

It is not:

- a permanent global ownership framework
- a hidden winner-selection system
- a universal priority engine
- a general behavior policy language

### Scope

For now, validate only non-blendable transform-like channels:

- movement
- rotation

Default assumption:

- these channels are non-blendable

If two incompatible writers try to affect the same channel in the same frame, the dev runtime should report an error.

### Production Behavior

This validator should be injected only in development/debug builds and stripped entirely from production builds.

Production runtime should not carry:

- validation overhead
- debug conflict bookkeeping
- enforcement machinery that only exists to catch authored policy mistakes during development

## Why Runtime Validation Still Matters

Compile-time checks are not enough because many conflicts are dynamic:

- current FSM state
- current user input
- current path active/inactive state
- current drag timing
- destroyed vs live entity references

Those are runtime facts.

The benefit of dev runtime validation is:

1. no silent wrong behavior
2. direct error messages instead of last-writer-wins bugs
3. confidence while evolving FSM/capability interactions

## Compile-Time Responsibilities

Compile time should still do structural validation.

Examples:

- malformed FSM definitions
- unknown target states
- invalid helper usage
- invalid lifecycle shape

But compile time should not try to fully solve dynamic transform conflict detection.

The split should be:

- compile time: structure
- runtime dev validator: dynamic conflict detection

## Behavior Policy vs Validation

This distinction is critical.

### Author Policy

Authors define:

- whether drag is allowed in a given state
- whether path follow starts or stops on a transition
- whether an interaction interrupts another behavior
- whether a state transition is accepted or rejected

### Runtime Validation

Runtime only checks:

- did the authored policy accidentally leave two incompatible transform behaviors active at once?

If yes:

- dev runtime throws or reports the conflict

This keeps policy flexible without making the runtime choose behavior on the author’s behalf.

## Blendable vs Non-Blendable

We should not build a full general blend taxonomy now.

That would add unnecessary maintenance and policy overhead.

Current rule:

- assume movement and rotation are non-blendable
- validate them as exclusive in development

Future channels can be classified only when a real need exists.

Examples of likely future blendable candidates:

- opacity
- some camera effects
- some animation layers

But we should not design those now.

The hard rule for the current phase is:

- no speculative blend system

## Cleanup Required For The Existing Authority System

The current authority work should be reframed and reduced.

### Keep

- an internal low-level transform validation point in development builds
- runtime regression coverage for dynamic conflicts

### Delete / De-emphasize

- any framing that presents authority as a peer model beside FSM
- any framing that implies a permanent high-level priority framework
- any assumption that runtime should choose winners by default
- any expectation that authors should manage acquire/release directly
- any description of the transform validation layer as a parallel behavior system
- any permanent production behavior that exists only to validate conflicts

### Replace With

- FSM as the central behavior model
- dev-only transform conflict validation as a narrow implementation detail under FSM behavior

## Persistent Capabilities Under FSM

FSM needs persistent capabilities underneath it.

At minimum for the current transform domain:

- path follow
- drag
- controller
- manual/home transform behavior

FSM should activate/deactivate or configure those capabilities.

It should not become a second motion/render runtime by itself.

## First Concrete Domain

Apply this model to transform first.

Channels:

- movement
- rotation

First proof case:

- Pixel Flow props

Why:

- the states are already obvious
- the current ad hoc control flow is real
- drag/path/home behavior interactions already exist

## Concrete Rollout

### Step 1

Keep the current minimal FSM surface and expand it deliberately:

- `fsm`
- `sendState(...)`
- `matchesState(...)`
- `onEnter`
- `onExit`
- `fsm.onUpdate`

### Step 2

Move more Pixel Flow prop behavior under FSM lifecycle.

Reduce:

- manual flag branching
- ad hoc transform coordination logic

### Step 3

Reduce the authority system to a dev-only transform conflict validator.

Keep it narrow:

- movement conflict detection
- rotation conflict detection

Strip it from production builds.

### Step 4

Document a small explicit policy for each capability:

- what states activate it
- what states deactivate it
- what transitions start/stop it

### Step 5

Only after the transform/FSM model is stable, decide whether a future channel actually needs explicit blending semantics.

## Hard Rules

1. ECS/component stores remain the source of truth for gameplay and resolved render state.
2. FSM is the primary author-facing behavior framework.
3. Runtime must not silently choose behavior winners by default.
4. Behavior policy belongs to authored FSM logic, not to hidden runtime priority ladders.
5. Runtime conflict validation is development-only and must be stripped from production builds.
6. Movement and rotation are non-blendable by default in the current phase.
7. Blendability should only be introduced when a concrete future case requires it.
8. FSM current state should move toward ECS-backed storage rather than remaining hidden runtime truth.
9. No legacy control-flow path should remain once an FSM-driven behavior path replaces it.

## Recommendation

Adopt this model going forward:

- authored gameplay state for truth
- persistent capabilities for long-lived behavior
- FSM for disciplined behavior policy
- dev-only runtime validation for illegal low-level transform conflicts

That gives us:

- more author flexibility
- less flag soup
- no hidden runtime priority system
- better development-time correctness
- a cleaner path to future tween, animation, autoplay, and physics work
