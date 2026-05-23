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

## Current Status

This document started as a recovery plan. It is now mostly a status and follow-up plan.

What is already complete:

- retained render cleanup is fixed
- the drop-zone stale prop/duplicate render bug is fixed
- repeated render is stable enough to use as a normal TS-native pattern
- Pixel Flow no longer relies on the original render-retention workaround
- `destroy(...)` exists and is proven on:
  - one-shot collectibles
  - depleted Pixel Flow props
- `activate(...)` / `deactivate(...)` exist as runtime participation primitives
- `raycast(...)` exists and is used in Pixel Flow
- `collection(...)` exists and is used for:
  - board cells
  - props
  - repeated runtime-driven collections
- collection mappers support:
  - `from`
  - `with(item, index)`
  - `range(...)`
- direct collection state access now lowers canonically through:
  - collection index -> entity id
  - canonical store access

What is still incomplete:

- this plan document is no longer primarily about “recovery”
- some sibling design docs still need sync passes so they match the final implementation exactly
- raycasting is still a first useful implementation, not the final multi-mode spatial-query design
- Pixel Flow currently uses `destroy(...)` for hit cells, not a richer inactive visual-slot model

Practical reading of the current state:

- Phase 1 is complete
- most of Phase 2 is complete
- a meaningful part of Phases 3 and 4 has already happened through the implementation of:
  - destruction
  - activation
  - raycast
  - collections
  - collection mappers
  - canonical ECS/state-store cleanup

So the project is no longer in “recover the broken template” mode.
It is now in:

- consolidate the architecture
- sync the docs
- choose the next primitive track deliberately

## Current Diagnosis

The original diagnosis was correct, and the main issues it pointed to have now been addressed:

- retained render ownership and cleanup
- destruction semantics
- collection-backed authoring pressure
- path/data-driven template structure

The current pressure is different now.

The remaining question is not:

- “why is Pixel Flow broken?”

It is:

- “which of the patterns we proved in Pixel Flow should become stable language/runtime foundations?”

The strongest remaining open pressure is around spatial-query design and its follow-up semantics:

- raycast modes / participation rules
- inactive vs destroyed visual/state models
- whether discrete/grid-oriented query helpers should join the generic raycast family later

## Recovery Plan For The Current Prototype

### Phase 1: Stabilize Render Ownership

Status:

- complete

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

Status:

- mostly complete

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

### Phase 2 Step-By-Step

The next problem is no longer “render cleanup is broken”.
It is that Pixel Flow is still authored in an exploded style:

- many individually named pixels
- many individually named plates
- repeated `else if` chains for path stops
- scalar-by-scalar state mutation where structured data would be clearer

That is not the authoring shape we want to normalize.

#### Step 1. Move repeated gameplay data into collections

Goal:

- stop encoding board and conveyor structure as many separately named entities and branches

Tasks:

- represent pixels, props, plates, and conveyor stops as authored collections where possible
- prefer array/record state over many repeated top-level names
- keep the world shape narrow and game-facing, not runtime-facing

Examples of the pressure we want to remove:

- `pixel_4_3`, `pixel_4_4`, ...
- `plate1`, `plate2`, `plate3` as fully duplicated logic
- hardcoded per-stop `if/else if` movement ladders

Exit condition:

- the next rewrite can express board and conveyor data as collections instead of exploded siblings

#### Step 2. Use repeated render as normal TS iteration, not manual expansion

Goal:

- make repeated render do real work for the template

Tasks:

- render pixels by iterating a grid/list instead of naming every pixel explicitly
- render plates/markers through iteration where identity is repeated and data-driven
- keep the authored surface as:
  - normal loops
  - `render(...)`
  - layout helpers

Important constraint:

- do not reintroduce a special repeated-render DSL surface
- the proving form should stay TS-native

Exit condition:

- at least one meaningful section of Pixel Flow uses loop + `render(...)` instead of manual duplication

#### Step 3. Add object/collection-friendly state update patterns

Goal:

- reduce verbose scalar-by-scalar state mutation when the real meaning is structured state replacement or structured update

Tasks:

- evaluate whether local/system-scope structured values and object-literal updates materially improve Pixel Flow
- test whether patterns like:
  - `self.state = { ... }`
  - collection item update
  - derived local records
    are justified and lower cleanly
- reject this if it only creates syntax sugar without reducing real duplication

Important note:

- this should be proven by simpler authored logic, not by copying JS habits mechanically

Exit condition:

- we know whether structured/object-style state update is a real missing feature or just a readability preference

#### Step 4. Introduce collection-first path helpers

Goal:

- replace manual conveyor step ladders with data-driven path traversal and path distribution

Tasks:

- design path helpers so authored path data can be:
  - traversed for movement
  - projected/distributed for rendering
- keep the helper family composable with:
  - `gridPositions(...)`
  - `ringPositions(...)`
  - `shuffle(...)`
- prefer outputs that can participate in the same collection algebra:
  - ideally `List<Vec3>` for layout/distribution

This is the part that should eliminate code like:

- `if progress === 0 moveTo(...) else if progress === 1 moveTo(...) ...`

Exit condition:

- conveyor movement or distribution is expressed from path data rather than hardcoded step ladders

#### Step 5. Rewrite Pixel Flow around data + iteration

Goal:

- prove that the language/runtime direction leads to a materially better authored game architecture

Tasks:

- rebuild the template using:
  - collections
  - loop + `render(...)`
  - collection-friendly layout helpers
  - path-driven movement/distribution
- compare the rewritten version against the current one on:
  - authored size
  - repeated logic
  - clarity of state transitions
  - generated/runtime complexity

Exit condition:

- Pixel Flow no longer reads like hand-expanded ECS boilerplate
- the rewrite demonstrates at least one clear language/runtime improvement worth keeping

Implemented proof so far:

- cells are collection-backed
- props are collection-backed
- plates/rack logic is loop- and collection-driven
- conveyor movement uses path-stop data instead of hand-expanded ladders
- object-style collection item replacement is supported and used
- repeated render is used as a normal TS-native pattern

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

Status:

- partially complete already

Already extracted and implemented from this process:

- destruction semantics
- activation semantics
- collection entities
- collection mappers
- raycast helper
- canonical collection state/store lowering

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

Status:

- actively in progress, but no longer hypothetical

Proven in Pixel Flow already:

- `destroy(...)`
- `raycast(...)`
- `collection(...)`
- `range(...)`
- mapper-driven collection generation
- data-driven path stops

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

## 7. Directional Spatial Queries / Ray-Like Queries

### Recommendation

Yes, this is now a real candidate primitive family.

Pixel Flow exposed a genuine need for a generic spatial query that behaves like raycasting:

- start from an origin
- move in a direction
- consider many possible hits along that direction
- return the closest valid hit

But the first version should **not** be raw Three.js mesh raycasting.

The primitive should be:

- generic
- accurate
- directional
- composable
- driven by gameplay space first

That means the first design target is a logical/query primitive with raycasting semantics, not a renderer-coupled helper.

### Why this is needed

The current Pixel Flow perimeter approach is the wrong foundation:

- perimeter membership is being computed and stored manually
- candidate attack order is generated manually from belt progress
- the authored logic is describing spatial selection indirectly instead of asking the runtime a direct spatial question

What the game actually wants is:

- "from this prop or plate position, toward the board center, what is the first occupied cell I hit?"

That is a general spatial query, not a Pixel Flow-specific mechanic.

### Primitive direction

The primitive family should support semantics like:

- cast from origin
- use a direction
- inspect an ordered hit sequence
- return the nearest matching hit

The exact API can vary later, but the conceptual model should be close to:

- `raycast(...)`
- `firstHitAlong(...)`
- `queryAlongRay(...)`

What matters is that the language surface expresses:

- origin
- direction
- candidate set / participation set
- first-hit semantics
- optional filtering

### Pixel Flow proof

Pixel Flow is a strong proof case for this primitive.

The replacement target is:

- no stored `perimeter` field
- no manually expanded candidate lists based on plate progress
- no cell-by-cell generated `if / else if` chains

Instead, the template should be able to say, in effect:

- cast toward the board center
- ignore non-occupied cells
- take the first hit
- if the color matches, clear that cell and decrement stock

That is a materially cleaner authoring model, and it proves this is not a one-off helper request.

### Relationship to ECS and cell lifecycle

This should work hand in hand with bitECS and collection-backed board state.

Important constraint:

- board cells that represent logical board state should not need to be destroyed
- spatial queries should ignore cells whose state says they are empty / dead / not occupied

So the first query behavior should be:

- skip cells that are not currently participating according to gameplay state

not:

- require authors to manually filter candidate lists every time

### bitECS integration

The first backend shape should be logical and data-driven:

- candidate participation derived from ECS-backed state or collection-backed state
- spatial query execution in runtime helpers
- no requirement to raycast against Three.js meshes

Expected initial backend shape:

- helper/query oriented
- backend-powered
- works over authored board/entity data
- returns the nearest matching participant

Later, if other templates justify it, this family can widen to true world-space / mesh-aware raycasting.

### Long-term widening

If later templates justify it, this primitive family can grow into broader capabilities:

- world picking
- line-of-sight
- aim-based selection
- true scene/world raycasts

But those should be treated as expansions of the same spatial-query family, not as the initial requirement.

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
