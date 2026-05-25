# FSM Design

## Goal

FSM should become the main author-facing behavior framework.

Its job is to give authors a disciplined way to define:

- states
- events
- transitions
- lifecycle hooks
- behavior policy

without forcing them into:

- flag soup
- scattered explicit control flow
- hidden priority systems

FSM is the central model for behavior.

It is not a side feature under a separate runtime ownership model.

## Relationship To The Runtime

The intended stack is:

1. entity/component-backed gameplay state
2. FSM-driven behavior policy
3. persistent capabilities
4. `onUpdate` for continuous logic
5. dev-only low-level transform conflict validation

That means:

- FSM is the central behavior model
- low-level runtime validation is subordinate to FSM
- transform conflict checking is only a development-time safety net
- there should not be a parallel author-facing authority model beside FSM

## Migration Stance

This design should be implemented with aggressive cleanup.

Hard rules:

- no backwards compatibility
- no wrappers or shims
- no dual behavior paths
- no legacy control-flow behavior left alive once an FSM path replaces it

If a behavior is moved under FSM lifecycle, the old ad hoc branching path should be deleted.

## Scope

First implementation should remain intentionally small but pointed in the right direction.

### Current minimal surface

Included now:

- explicit current state
- explicit event dispatch
- explicit state matching

Current surface:

- `events`
- `fsm`
- `onUpdate`
- `fsm.onEnter`
- `fsm.onExit`
- `fsm.onUpdate`
- `sendState(...)`
- `matchesState(...)`

With these rules:

- `events` is for discrete runtime/user events only
- `onUpdate` is the continuous per-frame hook
- `systems` should be removed and replaced by `onUpdate`
- `events` should not include `onUpdate`

### Implemented lifecycle surface

Implemented now:

- `onEnter`
- `onExit`
- `fsm.onUpdate`

Still intentionally missing:

- guarded transitions
- transition effects
- richer transition payload ergonomics

### Not included yet

- hierarchy
- parallel states
- delayed transitions
- actors
- behavior trees
- visual tooling
- speculative blend policy

## Storage Direction

### Bootstrap step

The current first slice may keep FSM instances in a runtime registry.

That is acceptable as an implementation bootstrap only.

### Target design

Preferred end-state:

- FSM current state is ECS-backed
- runtime FSM instance is execution machinery/cache only

This matches the single-source-of-truth rule:

- ECS/component stores hold real gameplay/runtime truth
- runtime FSM machinery handles event dispatch and lifecycle execution

At minimum:

- current FSM state should move to ECS-backed storage

Context can be staged:

- important/public context should move toward ECS-backed storage
- purely transient execution details may remain runtime-only

## Runtime Shape

The FSM runtime should live in its own directory and remain modular:

- `/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/three-runtime/src/runtime/fsm/`

Current modules:

- `types.ts`
- `machine.ts`
- `instance.ts`
- `entity.ts`
- `index.ts`

This is the right structure to expand without turning FSM into a single large runtime file.

## Semantics

FSM owns:

- behavior mode
- transition discipline
- lifecycle execution
- behavior policy

FSM does not own:

- resolved transform storage
- render state storage
- general gameplay state storage
- permanent ownership/priority policy outside authored behavior logic

Instead, the model is:

1. FSM enters a state
2. that state activates, deactivates, or configures one or more persistent capabilities
3. those capabilities enact behavior
4. development-only low-level validation can detect illegal transform conflicts if authored policy accidentally leaves incompatible behaviors active together

## Capability Control Model

FSM should control behavior through persistent capabilities.

For the current transform domain, the important capabilities are:

- home/manual transform behavior
- drag
- path follow
- controller

FSM should not directly become a transform system by itself.

It should orchestrate which behavior is active and when.

Those persistent capabilities should generally be declared as data-backed runtime capabilities and controlled through helpers.

That means:

- authors declare capability configuration on the entity
- runtime instantiates the long-lived controller/capability
- FSM lifecycle, events, and update logic call helpers to control it

This is the preferred pattern for long-lived behavior.

Examples:

- entering `dragging`
  - enables drag behavior
- entering `onBelt`
  - starts path follow
- exiting `onBelt`
  - stops path follow
- entering `atHome`
  - enables home/manual placement behavior

### Data + Helper Pattern

We should prefer this capability model:

- data declares the capability
- runtime instantiates the long-lived backing object
- helpers provide the imperative control surface

This already matches the direction of:

- `pathFollow`
  - declared as component data
  - controlled through helpers such as:
    - `startPath(...)`
    - `stopPath(...)`

And it should become the model for sound too.

For sound, the intended shape is:

- sound mappings/config declared on the entity
- lowered to long-lived sound controllers
- controlled later through helpers such as:
  - `play(...)`
  - `stop(...)`
  - `pause(...)`
  - `resume(...)`
  - `setVolume(...)`

Sound declaration data should be allowed to carry lifecycle defaults such as:

- `autoplay`
- `loop`
- `paused`
- `volume`

This is preferable to reserving `systems` for long-lived runtime systems.

## Current Proof Status

The first real EC-FSM proof is now implemented in Pixel Flow.

Implemented:

- `prop` FSM
  - `atHome`
  - `dragging`
  - `inDropZone`
  - `onBelt`
  - `depleted`
- `beltPlate` FSM
  - `parked`
  - `carrying`
- `rack` FSM
  - `idle`
  - `dispatching`

The main Pixel Flow gameplay lifecycle is now routed through FSM-driven behavior instead of the old open-ended control-flow path.

That means this document is no longer speculative for the transform domain.
It is the implementation direction already in use.

## Current Gaps

The remaining meaningful design work is:

- guarded transition authoring
- transition effect ergonomics
- FSM context policy
- debugging/tooling surface
- broader application to non-transform domains such as:
  - sound
  - tween/animation
  - physics
  - `depleted`
- `beltPlate` FSM
  - `parked`
  - `carrying`
- `rack` FSM
  - `idle`
  - `dispatching`

So the main Pixel Flow handoff path is now FSM-driven across:

- prop lifecycle
- plate lifecycle
- rack dispatch lifecycle

## Events vs Update

The surface should separate these clearly.

### `events`

Use `events` for:

- touch/pointer input
- drag lifecycle
- overlap enter/exit
- other discrete runtime callbacks

Examples:

- `touchStart`
- `dragStart`
- `dragMove`
- `dragEnd`
- `enter`
- `exit`

### `onUpdate`

Use `onUpdate` for:

- continuous polling
- timers
- HUD syncing
- repeated sensing/raycast logic
- procedural logic that must run every frame

Do not keep a broad `systems` bucket once `onUpdate` exists.
Do not reuse `onUpdate` as a second meaning for long-lived runtime systems either.

The long-term authored surface should be:

- `events`
- `fsm`
- `onUpdate`

## Lifecycle Methods

Lifecycle methods are the next important design step.

### `onEnter`

Use `onEnter` for:

- starting a capability
- enabling a behavior
- initializing state-specific setup
- snapping into a state-specific configuration if appropriate

Examples:

- `onEnter("dragging")`
  - enable drag behavior
- `onEnter("onBelt")`
  - start path follow
- `onEnter("atHome")`
  - resume home/manual placement

### `onExit`

Use `onExit` for:

- stopping a capability
- cleaning up behavior-specific state
- ending a state-specific attachment/configuration

Examples:

- `onExit("dragging")`
  - stop drag behavior
- `onExit("onBelt")`
  - stop path follow

### `fsm.onUpdate`

Use `fsm.onUpdate` for:

- behavior-local continuous logic
- continuous logic that should run only while one FSM state is active

Do not use it to recreate global uncontrolled mutation patterns.

This is distinct from top-level `onUpdate`:

- top-level `onUpdate` is entity-wide continuous logic
- `fsm.onUpdate` is behavior-local continuous logic under FSM

## Author Policy

FSM should be where authors define behavior policy explicitly.

Examples:

- reject drag while `onBelt`
- allow drag while `atHome`
- dispatch to belt only from `inDropZone`
- deplete only from active carrying states

This is better than runtime choosing winners through hidden precedence.

### Example

Prop drag policy:

- if state is `onBelt`, drag start is rejected
- if state is `atHome`, drag start transitions to `dragging`

That policy belongs in the FSM logic.

The runtime should not decide that drag automatically interrupts path follow as a universal rule.

## Pixel Flow Proof

Pixel Flow props were the first proof case, and that proof is now in place.

Current prop states:

- `atHome`
- `dragging`
- `inDropZone`
- `onBelt`
- `depleted`

Current mapping:

- `atHome`
  - home/manual placement behavior active
- `dragging`
  - drag active
- `inDropZone`
  - anchored/drop-zone placement behavior active
- `onBelt`
  - path follow active
- `depleted`
  - destroy on enter

The proof has also expanded beyond props:

- plates now use FSM-backed parked/carrying lifecycle
- rack dispatch now uses FSM-backed idle/dispatching lifecycle

## Dev-Only Runtime Validation

### Purpose

The runtime should still have a low-level development-time validator for illegal transform conflicts.

Its job is narrow:

- detect incompatible simultaneous movement writers
- detect incompatible simultaneous rotation writers
- fail loudly in development

### Important constraint

This validator is not a parallel behavior model.

It is not:

- author-facing policy
- a permanent priority system
- a winner-selection framework

It exists only to validate the consequences of FSM-driven behavior policy.

### Production

This validation should be injected in development/debug builds only and stripped from production builds entirely.

## Blendability

Do not design a full generic blend system now.

For the current phase:

- treat movement as non-blendable
- treat rotation as non-blendable

If two incompatible behaviors affect those channels together, dev validation should catch it.

Only introduce explicit blendable channels when a real future case requires it.

## Design Rules

Authors should eventually control:

- state
- events
- transitions
- lifecycle hooks
- capability activation/deactivation policy

Authors should not control:

- raw transform ownership numbers
- lock acquisition APIs
- release choreography
- hidden runtime priorities

Those low-level mechanics should remain internal implementation detail.

## Cleanup Rules

Once an FSM-driven behavior path exists:

- delete the old flag-driven path
- delete old local workaround control flow that exists only to avoid behavior conflicts
- do not keep legacy behavior logic alive “just in case”

This applies especially to:

- manual path-follow orchestration
- drag/path/home transform coordination hacks
- duplicated state flags that only existed to emulate explicit behavior modes

## Immediate Next Code Steps

1. implement `fsm.onUpdate`
2. decide the first ECS-backed representation for current FSM state
3. migrate more Pixel Flow prop behavior into lifecycle-driven capability control
4. keep top-level `onUpdate` only for truly cross-state logic
5. remove the remaining inline control flow that FSM should absorb

## Recommendation

Use FSM as the central behavior architecture going forward.

Build on top of:

- ECS-backed authored/runtime truth
- persistent capabilities
- explicit lifecycle hooks
- dev-only low-level transform conflict validation

That gives:

- better author discipline
- more flexibility than hidden priorities
- less flag soup
- cleaner behavior composition
- a better foundation for future tween, autoplay, animation, and physics work
