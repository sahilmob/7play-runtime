# Pixel Flow Recovery And Primitive Design Plan

## Purpose

This document defines:

1. how to recover the currently broken `pixelFlowPrototype`
2. which language/runtime pressures it exposed
3. which new primitives or helper families are justified next
4. which proposed primitives are **not** justified yet

The immediate goal is to stop thrashing on the template and move to a staged plan.

We should also be explicit about one quality bar:

- workaround-style prototype patterns are not automatically acceptable language patterns

If a template currently relies on:

- moving entities off-board to fake disappearance
- keeping dead gameplay entities alive only because teardown is awkward
- manual lifecycle flags where the real meaning is "this thing is gone"

then that should be treated as a language/runtime gap to close, not as the foundation we want authors to copy.

This document should be read together with:

- [Playable-Ad Language Strategy](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/playable-ad-language-strategy.md)

That means every proposed feature here must satisfy two extra constraints:

1. it must be proven useful through a real playable-ad authoring loop
2. it must have a clear lowering/runtime story for the current Three.js + bitECS backend

For now, the proof surface can stay narrow:

- `pixelFlowPrototype` is the active proving template

That is acceptable as long as we treat each addition as:

- provisional until it simplifies the prototype materially
- still subject to later confirmation from another playable-ad family

## Current Diagnosis

The broken prototype is not primarily failing because the TS-native DSL is missing an event bus, pub/sub, or behavior trees.

The strongest current failure is in **render lifecycle semantics**:

- the waiting prop in the drop zone remains visible after state changes
- branch/loop-driven `render(...)` usage is leaving stale instances behind

This means the first problem is not gameplay authoring expressiveness.  
It is that retained rendering is not cleaning up correctly when conditions become false or when a render owner stops producing a previously emitted render key.

There is now a second concrete pressure too:

- entity destruction semantics are too manual

Pixel Flow already exposed cases where the desired gameplay meaning is not "hide this thing for now" but "this thing is done and should stop participating in the simulation." If authors must coordinate flags, hidden positions, and template-specific cleanup just to approximate destruction, that is not a good full-game foundation.

## Recovery Plan For The Current Prototype

### Phase 1: Stabilize Render Ownership

Goal:

- make the current prototype behave correctly without introducing new author-facing primitives yet

Tasks:

- audit generated `threejs` code for conditional `render(...)` teardown behavior
- verify how `__reconcileRepeatedEntity(...)` behaves when a previous render branch no longer runs
- introduce explicit cleanup for retained renders when:
  - an `if` condition becomes false
  - a loop iteration no longer exists
  - a render owner changes which keyed children it emits
- confirm that a render emitted from one update frame is removed if not emitted again in the next frame

Expected result:

- the drop-zone prop disappears once dispatched
- repeated render through normal loops becomes trustworthy

### Phase 1 Step-By-Step

This is the first actual implementation plan.

#### Step 1. Capture the failing behavior with regression tests

Goal:

- lock the current bug down before changing generation/runtime behavior

Tasks:

- add a focused generation/runtime regression for:
  - conditional render cleanup when an `if` branch becomes false
  - repeated render cleanup when a previously emitted item is no longer emitted
- add a Pixel Flow-specific regression proving:
  - the waiting prop render is not retained after dispatch

Suggested places:

- `packages/ts-frontend/test/generate/threejs.test.ts`
- `packages/templates/test/demo.test.ts`

Exit condition:

- tests fail on current broken behavior and describe the bug clearly

#### Step 2. Trace retained render ownership in generated output

Goal:

- understand exactly where cleanup is missing

Tasks:

- inspect the generated `threejs` output for:
  - `dropZone.renderWaitingProp()`
  - loop-driven `render(...)`
  - `__reconcileRepeatedEntity(...)` callsites
- identify:
  - how render keys are created
  - how render owners track emitted keys per frame
  - where cleanup should happen when a key is not re-emitted

Exit condition:

- there is a written implementation note or code comment identifying the exact missing cleanup seam

#### Step 3. Add per-owner frame bookkeeping for emitted render keys

Goal:

- make each update owner know which render keys were produced in the current frame

Tasks:

- introduce runtime bookkeeping for:
  - render owner id/entity
  - emitted render keys this frame
  - previously retained render keys
- separate:
  - “key emitted this frame”
  - “key retained from a previous frame”

bitECS/runtime expectation:

- this should remain runtime entity ownership data
- it does not need a new gameplay ECS primitive
- use normal runtime-side maps/registries unless a real ECS storage reason appears

Exit condition:

- runtime can compare current-frame emitted keys against retained keys for each owner

#### Step 4. Add teardown for keys not emitted in the next frame

Goal:

- remove stale rendered entities when their source branch/loop item disappears

Tasks:

- after an owner finishes its update/render pass:
  - detect retained keys not emitted this frame
  - destroy or detach the corresponding rendered entities
  - remove those keys from the retained registry
- make sure teardown works for:
  - conditional `if` render disappearance
  - loop shrinkage
  - item replacement where keys change

Exit condition:

- stale rendered entities are removed automatically without template-level cleanup logic

#### Step 5. Verify update-order behavior against Pixel Flow

Goal:

- confirm that the waiting prop bug is actually resolved end-to-end

Tasks:

- verify the order of:
  - `rack.dispatchWaitingProp()`
  - `dropZone.renderWaitingProp()`
- confirm:
  - state changes already happen correctly
  - only retained render cleanup was missing
- rerun the Pixel Flow prototype after runtime cleanup is in place

Exit condition:

- dispatched prop no longer remains visible in the drop zone

#### Step 6. Re-test loop-based render stability

Goal:

- ensure the fix holds for general TS-native render usage

Tasks:

- verify:
  - loop + `render(...)`
  - conditional `render(...)`
  - nested loop + `render(...)`
- ensure no regressions in:
  - rendered prefab updates
  - repeated render through normal loops
  - overlap/touch/drag-bearing rendered prefabs

Exit condition:

- all relevant generation/runtime tests pass

#### Step 7. Simplify Pixel Flow after the runtime fix

Goal:

- remove workaround-style structure that only existed because render cleanup was unreliable

Tasks:

- reduce ad hoc render guards where possible
- keep only the gameplay logic that still matters after cleanup is correct
- reintroduce visual counters only if they can be rendered cleanly

Exit condition:

- the template is simpler after the backend fix, not more complicated

### Phase 1 Deliverables

- regression tests for conditional and loop-based render cleanup
- runtime/generation fix for stale retained renders
- verified Pixel Flow drop-zone cleanup
- a cleaner post-fix `pixelFlowPrototype`

### Phase 1 Definition Of Done

Phase 1 is complete when:

1. a waiting prop disappears from the drop zone immediately after dispatch
2. conditional `render(...)` output is removed when its branch becomes false
3. loop-driven `render(...)` output is removed when the iteration set shrinks
4. existing repeated-render and rendered-prefab tests still pass
5. Pixel Flow no longer relies on template-level workarounds for retained render cleanup

### Phase 2: Rebuild Pixel Flow On Top Of Fixed Render Semantics

Goal:

- simplify the template once the backend/runtime behavior is correct

Tasks:

- reduce one-off duplicated render branches in `pixelFlowPrototype`
- keep one active render site per logical repeated element where possible
- keep decorative UI minimal until the board flow is correct
- reintroduce counters only after motion, loading, killing, and return/remove rules are stable

Expected result:

- a clean, understandable board-game prototype
- less template-specific workaround logic

### Phase 3: Extract Repeated Authoring Patterns

Goal:

- identify patterns that should become first-class helpers or primitives

Tasks:

- identify repeated patterns across:
  - plate progression
  - path stop traversal
  - prop state transitions
  - board perimeter queries
- separate:
  - runtime bugs
  - authoring boilerplate
  - true missing language power

Expected result:

- only the real missing abstractions move forward

### Phase 4: Prove Candidate Features In The Same Template

Goal:

- use `pixelFlowPrototype` as the proving ground for the next feature set before widening the language surface

Tasks:

- for each candidate feature:
  - implement the smallest viable backend/frontend slice
  - rewrite one meaningful section of `pixelFlowPrototype` to use it
  - compare:
    - authored clarity
    - generated shape
    - runtime correctness
    - bitECS alignment
- reject any feature that does not materially simplify the template or improve correctness

Expected result:

- each accepted feature has a demonstrated win in the same prototype
- speculative features do not accumulate in the language surface

## Primitive / Helper Design Track

The Pixel Flow prototype currently justifies work in five areas.

## 1. Render Lifecycle Semantics

### Why it is needed

This is the highest-priority gap revealed by the prototype.

Current problems:

- conditional renders are not reliably removed
- repeated renders inside loops/branches can leave stale instances
- authoring looks correct but runtime ownership is not strong enough

### What should be introduced

This is primarily a **runtime/lowering contract improvement**, not a new surface primitive.

Needed capabilities:

- explicit retained-render ownership per update owner
- explicit cleanup when a previously emitted render key is missing in a later frame
- branch-safe and loop-safe reconciliation
- predictable key stability rules

### Design direction

Keep authored surface as:

- native `if`
- native `for`
- `render(...)`

Do **not** add a dedicated repeated-render authoring DSL again.

### Acceptance criteria

- a prop rendered in the drop zone disappears when `occupied` becomes false
- normal loop + `render(...)` becomes a safe default pattern

### Pixel Flow proof

Use the same template to prove:

- drop-zone render disappears immediately after dispatch
- conveyor plate visuals do not leak stale instances

### bitECS integration

This feature should lower into stronger runtime entity ownership, not new gameplay ECS components.

Needed backend behavior:

- per-owner bookkeeping for rendered child entities
- stable render keys per owner
- teardown of rendered entities that are not emitted in the next update pass
- reuse of existing ECS components on surviving rendered entities

This is primarily a generator/runtime integration improvement around:

- runtime entity ownership
- reconciliation
- cleanup

## 2. Collections And Composable Layout Helpers

### Why it is needed

Pixel Flow naturally wants collections and layout helpers for:

- prop definitions
- plate definitions
- path steps
- pixel cells
- row/column/perimeter scans
- grid-distributed rendering
- rack/distribution layouts

Right now too much of this is expanded manually into sibling entities and repeated logic.

### What should be introduced

Stronger support for:

- arrays/lists in authored state
- records/objects as authored data definitions
- iteration over those collections in systems
- predictable lowering of collection literals used inside systems

And clearer use of composable layout helpers:

- `gridPositions(...)`
- `ringPositions(...)`
- helper composition such as `shuffle(...)`

### Design direction

Stay TS-native:

- arrays
- objects
- `for...of`
- local constants

Improve lowering and semantic support instead of inventing a custom list DSL.

The current direction should keep `gridPositions(...)` and `ringPositions(...)` as real helpers.
The next useful step is not replacing them. It is making them more composable.

### Acceptance criteria

- path stops can be authored as one array
- board cell data can be authored as arrays/records
- systems can iterate those values without large manual expansion
- grid/ring output can be transformed compositionally where useful

### Pixel Flow proof

Use the same template to rewrite:

- conveyor stop data
- prop definitions
- plate definitions
- pixel board metadata
- pixel grid placement
- prop rack placement

The feature is only accepted if the template becomes materially smaller and clearer.

### bitECS integration

Collections should remain authored/program data first.  
They should not automatically imply ECS storage.

Expected lowering split:

- static authored collections -> emitted JS arrays/records
- mutable entity-local scalar fields that need ECS access -> existing ECS store components
- collection-driven rendering/logic -> ordinary generated loops over JS data

Only introduce ECS-backed collection storage if a real template requires shared mutable collection state across entities at runtime.

### Layout helper follow-up

The current likely next helper candidate is:

- `shuffle(...)`

Intended use:

- `shuffle(gridPositions(...))`
- `shuffle(ringPositions(...))`
- `shuffle(pathPositions(...))`

This should be treated as a helper-level composition feature, not a new family-specific Pixel View primitive.

### Composition rule

The preferred composition contract should be:

- layout helpers produce `List<Vec3>`
- `shuffle` consumes `List<Vec3>` and returns `List<Vec3>`

Target shape:

- `shuffle :: List<Vec3> -> List<Vec3>`

That means helpers such as:

- `gridPositions(...)`
- `ringPositions(...)`
- path-distribution helpers

should converge on the same output category where possible.

If a helper naturally produces a different shape, the design should prefer one of:

1. lifting it into `List<Vec3>`
2. adding a separate explicit projection helper

instead of making `shuffle` context-specific.

## 3. Destruction Semantics

### Why it is needed

For a scalable game runtime, authors need a clean way to say:

- this entity is done
- remove it from gameplay participation
- stop including it in ECS queries
- run the required runtime cleanup

without manually coordinating:

- `removed` flags
- hidden/off-board positions
- query guards
- duplicated visual cleanup logic

The current off-board workaround used in Pixel Flow is acceptable only as a temporary patch. It is not the ideal authoring or runtime model for a full game.

### Recommendation

Yes, destruction semantics should be treated as a real candidate primitive/helper family.

This is distinct from:

- retained render cleanup
- temporary visibility control

Retained render cleanup removes generated child instances when an owner stops emitting them.

Destruction semantics remove an actual authored runtime entity from the simulation.

### Pixel Flow proof

Pixel Flow can prove this feature in at least two ways:

- a prop that reaches `0` stock should leave the game without requiring hidden-position hacks
- a killed pixel should stop behaving like a live gameplay token without authors manually managing faux-removal patterns

The feature is justified only if it materially simplifies those flows in the same template.

### bitECS integration

The expected backend meaning is:

- destroy the runtime entity
- detach it from the Three.js scene graph
- stop running its update/event handlers
- remove it from ECS query participation
- clean up owned registrations and runtime bookkeeping

This should prefer a single authoritative destroy path rather than spreading responsibility across:

- flag changes
- component removal
- scene detach
- template-specific cleanup

### Likely authoring shape

The intended ergonomics are closer to:

- `destroy(self)`
- `destroy(otherEntity)`

than to manual `removed = true` plus `moveTo(hiddenVec)` patterns.

The exact surface should still be proved, but the direction should be:

- explicit
- terminal
- easy to reason about

### Admission rule

This candidate is justified if, after fixing render lifecycle, we still see that whole-game authoring would otherwise normalize hidden/off-board entity hacks.

## 4. Path Helpers

### Why it is needed

The conveyor is a real fixed-route traversal problem, and Pixel Flow also points toward path-based distribution.

What Pixel Flow needs is not full pathfinding.  
It needs easy authored progression over a known sequence of path steps.

### What should be introduced

Prefer helpers or helper-sized primitives for:

- authored path point arrays
- step-index progression
- maybe helper functions for path stepping and clamping
- distributing entities along a path

Possible directions:

- path arrays as normal authored data
- helper functions around step movement
- path-follow state helpers if needed later
- path sampling/distribution helpers for render layouts

Potential composable direction:

- `pathPositions(...)`
- `samplePath(...)`
- helpers that work both for:
  - movement over a path
  - drawing entities along a path

Preferred output contract:

- path layout helpers should produce `List<Vec3>` when used for distribution/drawing
- movement helpers may consume:
  - a `List<Vec3>`
  - or a path value that can be projected into `List<Vec3>` where needed

### What should not be introduced yet

- full pathfinding
- navmesh-like systems
- broad agent steering primitives

### Acceptance criteria

- conveyor movement logic becomes shorter and clearer
- path step logic is no longer expanded manually for every stop
- path-based distribution can be expressed without ad hoc one-off helpers
- path-distribution output composes cleanly with `shuffle(...)`

### Pixel Flow proof

Use the same template to replace manual conveyor step handling with:

- path point arrays
- path-step progression helpers
- authored traversal state that is simpler than the current explicit stop handling

And, if useful, replace some manual board/conveyor decoration with:

- path-based distribution helpers rather than bespoke placement logic

### bitECS integration

Start with path helpers lowering into:

- plain generated arrays of `Vector3`
- scalar ECS state such as:
  - current step index
  - active/inactive flags
  - cooldown/timer values

Do not introduce a path ECS component yet unless:

- multiple templates need runtime-managed path-follow state
- the generator starts duplicating the same emitted path-follow logic repeatedly

## 4. State-Machine Support

### Why it is needed

Pixel Flow has real lifecycle phases:

- prop:
  - `home`
  - `dragging`
  - `waiting`
  - `loaded`
  - `traveling`
  - `returning`
  - `removed`
- plate:
  - `parked`
  - `loaded`
  - `moving`
  - `finished`
  - `parked`

This is legitimate state-machine pressure.

### Recommendation

Do **not** introduce a full first-class state-machine primitive immediately.

First:

- fix render lifecycle
- improve collection support
- improve path helpers

Then reevaluate whether a lightweight state-machine helper is enough.

### Likely next step

Start with a pattern or helper design, not a language-level state-machine block.

Possible helper direction:

- enum-like mode values in state
- helper utilities for transition checks

### Acceptance criteria

Only move to a first-class primitive if:

- multiple prototypes repeat the same transition patterns
- a helper/pattern is still too noisy
- lowering and runtime semantics are clearly stable

### Pixel Flow proof

Use the same template to test whether:

- prop lifecycle code
- plate lifecycle code

becomes meaningfully clearer with a helper/pattern based state-machine style.

If enum-like state plus plain `if` checks is already clear enough, do not introduce a new primitive.

### bitECS integration

If state-machine support appears, the first backend shape should be minimal:

- a scalar ECS field or store value representing current mode/state
- generated comparisons and transitions in normal update logic

Do not introduce a full runtime state-machine interpreter unless multiple templates justify it.

## 5. Board / Grid Helpers

### Why it is needed

Pixel Flow is fundamentally a board game:

- grid cells
- neighbors
- perimeter checks
- row/column scanning
- target lookup

The game currently has to express board reasoning manually.

### What should be introduced

Prefer helper families for:

- neighbor lookup
- perimeter detection
- row/column iteration
- board coordinate conversion

These should be generic grid helpers, not Pixel Flow-specific helpers.

### What should not be introduced

- `pixelBoard(...)`
- Pixel View-specific DSL sections
- a dedicated mini-language for board games

### Acceptance criteria

- perimeter target selection becomes more readable
- board logic becomes data-driven instead of hand-expanded

### Pixel Flow proof

Use the same template to replace manual board logic for:

- perimeter checks
- neighbor checks
- row/column scans

The feature is justified only if it removes obvious manual expansion and still reads generically rather than Pixel-specific.

### bitECS integration

Board/grid helpers should usually lower into:

- generated loops over authored board data
- scalar ECS state for per-cell entities where runtime visibility/interaction matters

Avoid introducing a dedicated board ECS subsystem unless:

- multiple templates need shared runtime-managed grids
- generator/runtime duplication becomes substantial

## Proposed Priority Order

### Immediate

1. render lifecycle semantics
2. pixelFlow prototype recovery on top of fixed render semantics

### Near-term

3. destruction semantics
4. collections as stronger authored data/state
5. path helpers for fixed route traversal
6. board/grid helpers

### Later, only if still justified

7. state-machine helper or primitive

## Explicitly Not Prioritized Right Now

These are not the right response to the current prototype failure:

- pub/sub
- event bus
- behavior trees
- full pathfinding

Those may matter for different games later, but they are not the current bottleneck.

## 6. Collision / Overlap Primitives

### Why it is needed

Collision-style interaction is broadly useful across playable ads and games.

We already have overlap-style semantics in the language/runtime path, but the authoring surface is still weaker than it should be as a general-purpose primitive.

### Recommendation

Yes, collision/overlap should be treated as a real primitive family.

That means improving:

- authored collider / overlap-shape declaration
- clearer collision participation rules
- better overlap queries and triggers

This aligns with the broader language strategy more strongly than a Pixel View-specific mechanic helper would.

### Pixel Flow proof

Pixel Flow itself is not the strongest collision-heavy proof template, but it can still prove basic usefulness through:

- drag/drop zone occupancy
- perimeter interaction zones if needed later
- conveyor/board interaction checks if the design evolves in that direction

A second template should probably confirm this primitive family after the first pass.

### bitECS integration

This should lower into explicit ECS/runtime collision participation, not ad hoc per-template logic.

Expected backend shape:

- collider/overlap components
- explicit shape data
- runtime overlap systems and query helpers
- generated event/condition wiring over those systems

## 7. Ray Casting

### Recommendation

Not yet as a core next primitive.

Ray casting is useful, but it is not the same priority as collision/overlap.

Reason:

- collision/overlap is a broad gameplay primitive
- ray casting is more of a spatial query primitive
- many playable ads can get far with:
  - touch
  - drag
  - overlap/collision
  - simple hit targets

### When to introduce it

Ray casting should move up only when real templates require:

- world picking beyond current touch targeting
- directional spatial queries
- line-of-sight style logic
- aiming/selection mechanics that cannot be expressed cleanly with existing target models

### bitECS integration

If introduced later, ray casting should likely stay:

- helper/query oriented
- backend-powered
- not necessarily ECS-stored state by default

## Feature Admission Rule

Before any new primitive/helper from this plan is accepted:

1. it must simplify `pixelFlowPrototype` in a measurable way
2. it must keep the TS-native authoring direction intact
3. it must have a clear lowering story
4. it must have a clear bitECS/runtime storage/execution story
5. it must not be better explained as a backend bug or template cleanup

## Implementation Work Breakdown

### Track A: Runtime / Generation Fixes

- inspect retained render cleanup in the `threejs` generation/runtime path
- add teardown when conditional render owners stop emitting keys
- add focused regression tests for:
  - conditional render disappearing
  - loop render shrinking
  - path-followed render moving without duplication

### Track B: Pixel Flow Template Recovery

- simplify current template after runtime fix
- remove workaround duplication
- classify current hidden/off-board workarounds into:
  - visibility concerns
  - retained-render concerns
  - true destruction concerns
- reintroduce visual counters in a cleaner way only after flow is stable
- validate:
  - drag to drop zone
  - dispatch into first free plate
  - anti-clockwise traversal
  - perimeter killing
  - return or remove behavior

### Track C: Primitive Design

- destruction semantics proposal
- collections proposal
- path helper proposal
- board/grid helper proposal
- reevaluate state-machine need after those land

For each proposal, add:

- the exact Pixel Flow rewrite that proves it
- the lowering shape
- the bitECS integration shape
- the rejection criteria if the win is not strong enough

## Exit Criteria

This effort is complete when:

1. the waiting prop disappears from the drop zone after dispatch
2. only one prop instance appears on the conveyor at a time per active plate
3. no stale render artifacts remain after movement/state changes
4. the template code is materially smaller and more data-driven
5. the next primitive work is clearly staged instead of speculative
