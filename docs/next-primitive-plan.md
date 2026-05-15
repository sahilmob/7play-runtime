# Next Helper Plan

## Goal

Choose the next language step after:

- normalized analysis / lowered statement IR
- drag lifecycle primitives
- sound / movement / call-set lowering cleanup

The next gap is no longer primitive interaction support.
It is **helper semantics**.

## Current Checkpoint

The current primitive base now covers:

- `touchStart`
- `dragStart`
- `dragMove`
- `dragEnd`
- `pointer`
- `overlaps(...)`
- `visible`
- `time`
- `destroy()`

And the current first helper surface exists:

- `draggable`
- `droppable`
- `goalZone`

The important change is:

- primitives are now real
- helpers no longer need to hide missing infrastructure

That means the next job is to make helpers more meaningful, not to add another primitive family immediately.

## Recommendation

The next language slice should be:

- **semantic drag / drop helper refinement**

This should come before:

- a new gesture family
- hover / enter / exit primitives
- more domain-specific ad helpers

## Why This Is Next

We already proved:

- drag lifecycle works in 2D and 3D
- pointer-driven movement works
- overlap-based drop resolution works

What remains weak is helper meaning:

- `draggable` is still mostly “this entity participates in drag”
- `droppable` is still mostly a marker
- `goalZone` is still mostly a marker

That is enough for prototypes, but not yet a strong authoring layer.

## Classification

- `Helper refinement`

Why:

- the primitive layer is already present
- the problem is helper policy and ergonomics now
- we should not add new primitives just to avoid defining helper meaning

## What Should Improve

The next helper pass should make these helpers carry more intentional semantics.

### `draggable`

Current rough meaning:

- entity can be targeted by drag lifecycle events

Target meaning:

- entity is expected to be the direct manipulation target
- helper-backed validation should require the right primitive support automatically
- helper-backed templates should read clearly without repeating structural setup

### `droppable`

Current rough meaning:

- zone-like entity marker

Target meaning:

- entity is intended as a valid drop receiver
- helper should lower to the primitive capability set needed for overlap/drop resolution
- authoring should not require remembering low-level shape/capability details repeatedly

### `goalZone`

Current rough meaning:

- special droppable-like target marker

Target meaning:

- semantically “success target” rather than generic overlap receiver
- useful default for common playable-ad placement flows
- should stay a helper, not a primitive

## Scope

This pass should stay narrow.

It should focus on:

1. helper meaning
2. helper lowering
3. helper validation
4. helper-backed template ergonomics

It should **not** introduce:

- automatic snap behavior by default
- hidden score/state conventions
- magical auto-destroy / auto-place rules

Those would be too opinionated at this stage.

## Composition Model

The helper layer should still compose through primitives.

Desired shape:

```txt
draggable
  -> drag lifecycle participation

droppable / goalZone
  -> overlap-capable drop target

release logic
  -> still authored through dragEnd + overlaps(...) + state
```

So helpers should answer:

- who can be dragged?
- what can receive a drop?
- which targets are semantically “goal” targets?

But they should not fully replace:

- `dragEnd`
- `if`
- `overlaps(...)`
- state transitions

## Lowering Direction

The next pass should preserve the rule we just established:

- **helpers lower first**
- **generators consume lowered form**

That means:

- helper knowledge belongs in lowering / normalized analysis
- backend generators should not learn new helper names directly

This is the main guardrail against sliding back into generator mud.

## 2D Expectations

For 2D, helper refinement should make common drag/place authoring cleaner:

- draggable item
- target slot
- success zone

Typical authored shape should remain explicit:

```txt
components [
  draggable;
  sprite bean;
];

events [
  dragMove {
    moveTo pointer;
  };
  dragEnd {
    if overlaps(token, dropZone) {
      set state.placed true;
    };
  };
];
```

The helper improvement is not to remove primitives entirely.
It is to remove repeated capability/setup noise around them.

## 3D Expectations

For 3D, this pass matters more.

Right now, helpers work, but their distinct meaning is still relatively thin.

This pass should make 3D helper intent clearer:

- dragged model
- drop target volume / zone
- goal target semantics

Without introducing:

- implicit snapping
- implicit projection rules beyond current drag runtime

Those should remain explicit or later-helper territory.

## Template Impact

This pass should improve:

- `2d / drag-place`
- `2d / sort-into-slot`
- `3d / drag-to-zone`
- `3d / sort-into-slot`

The test is simple:

- can those templates be authored more clearly
- without forcing generators to relearn helper semantics directly

## Recommended Patterns

The helper layer should now be presented through two canonical authoring patterns.

### Generic Drop Receiver

Use `droppable` when the zone is a valid receiver, but not inherently the success target.

Typical use:

- preview slot
- staging slot
- intermediate bucket

Typical authored resolution:

```txt
if overlaps(token, previewSlot) {
  moveTo previewSlot.pos;
};
```

### Success Target

Use `goalZone` when the zone represents the intended completion target.

Typical use:

- final slot
- correct category target
- level-complete placement target

Typical authored resolution:

```txt
if overlaps(token, goalSlot) {
  set state.placed true;
  moveTo goalSlot.pos;
};
```

## Demo Curation

The demo/template set should present helpers in this order:

1. `drag-place`
   shows the minimal `draggable + goalZone` path
2. `sort-into-slot`
   shows `droppable` and `goalZone` side by side with explicit authored resolution

That gives users one simple success-target example first, then one richer example that clarifies why both helpers exist.

## Non-Goals

This pass is **not**:

- a new primitive family
- a hover / enter / exit pass
- a snap-to-grid system
- a full playable-ad prefab layer

It is specifically the next semantic cleanup on top of the drag/drop primitives we already have.

## Success Criteria

This step is successful if:

1. helper meaning becomes clearer in 2D and 3D
2. helper lowering remains centralized
3. code generation does not grow new authored-helper branches
4. templates become more ergonomic without becoming magical

## Recommended Follow-On Order

After this helper refinement:

1. decide whether zone lifecycle deserves primitives
   - enter / exit
   - or continue to prefer `update + overlaps(...)`

2. decide whether snap/drop-success should become helper policy
   - likely helper-level, not primitive-level

3. only then consider a new interaction family
   - swipe
   - hold
   - hover / enter / leave
