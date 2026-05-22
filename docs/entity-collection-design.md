# Entity Collection Design

## Scope

Introduce a first-class `collection(...)` primitive for persistent homogeneous entities.

This is for:

- many entities of one shape
- stable identity by index/key
- normal entity lifecycle and state

This is not:

- render-only repetition
- arrays of manual render handles
- a custom collection mini-language

## Target Authoring Shape

Collections live under `children`:

```ts
const root = {
  children: {
    cells: collection(boardCell, {
      from: gridPositions({
        origin: vec3(-2, 0, 2),
        cols: 7,
        rows: 5,
        step: vec3(0.72, 0, -0.72),
      }),
      with: (pos, index) => ({
        pos,
        goal: boardGoals[index],
        tint: boardTints[index],
      }),
    }),
  },
};
```

Access is array-like:

```ts
world.cells[10].state.occupied = false;
deactivate(world.cells[10]);
```

Normal entity semantics apply:

- `state`
- `systems`
- `events`
- `destroy(...)`
- `activate(...)`
- `deactivate(...)`

No special collection methods should be introduced first.

## Index / Placement Semantics

Current first version:

- `from` accepts either:
  - `List<Vec3>`
  - `List<{ pos: Vec3, ...stateOverrides }>`
- optional `with(item, index)` mapper returns the same flat override shape
- each item creates one entity instance
- instance index matches the `from` item index
- object items seed matching collection-item state fields from the item object
- mapper output can derive the same state fields from `item` and `index`

The collection instance should expose:

- stable index-based access: `world.cells[i]`
- optional `index` binding inside collected entity systems/events

This is enough for board-like cases where placement and per-item authored state need to travel together.

## Runtime Contract

`collection(...)` should compile to:

- persistent ECS entities
- runtime-managed collection registry
- direct index lookup, not ECS query lookup

`world.cells[10]` means:

- collection name + index -> entity id lookup

It must not mean:

- scan ECS world
- find the tenth matching entity

The runtime owns:

- collection name -> instance table
- index/key -> entity id mapping
- cleanup when collection size changes
- stable reuse when indexes remain

## ECS Integration

Each collection item is a normal entity:

- normal components
- normal state stores
- normal participation in overlap/raycast/input
- normal destroy / activate / deactivate lifecycle

Collections are not an alternative to ECS.
They are a structured way to instantiate and address many ECS entities.

## Relation To `render(...)`

Keep `render(...)` render-oriented.

Use `collection(...)` when authors need:

- direct item access
- persistent gameplay state per item
- lifecycle control per item
- query/raycast participation as real entities

Use `render(...)` when authors need:

- repeated visuals
- retained drawing
- no direct gameplay identity per instance

## Pixel Flow Proof

Pixel Flow board cells are the first proof case.

Target rewrite:

- replace `boardSurface.state.cells` object array
- replace `alive` as collection data
- create `cells: collection(boardCell, { from: gridPositions(...) })`
- keep each cell’s `goal` / `occupied` as entity state
- raycast returns `target`
- hit logic does:

```ts
const hit = raycast({ origin, direction })[0];
if (hit) {
  deactivate(hit.target);
}
```

That proves:

- cell identity is entity-backed
- activation is used for participation
- board layout comes from collection placement, not hand-authored cell objects

## Validation / Lowering Rules

Validation:

- `collection(...)` allowed only under `children`
- target must be an entity or prefab-like entity definition
- `from` must be either:
  - `List<Vec3>`
  - `List<{ pos: Vec3, ...stateOverrides }>`
- `with` must be an arrow/function mapper returning a flat override object

Lowering:

- create one collection registry entry
- create one entity template
- instantiate one persistent entity per `from` item
- expose collection binding on `world`

## Implementation Plan

### Step 1. Lock syntax

- `children.<name>: collection(entity, { from: List<Vec3> })`

### Step 2. Add runtime collection registry

- collection name -> indexed entity ids
- direct lookup path for `world.cells[i]`

### Step 3. Add frontend lowering

- recognize collection child declarations
- lower indexed world access
- expose item index binding if needed

### Step 4. Add tests

Cover:

- stable index lookup
- direct state access through `world.cells[i]`
- destroy/activate/deactivate on collection items
- collection shrink/grow behavior

### Step 5. Rewrite Pixel Flow cells

- board cells become collection items
- remove collection-state `alive`
- use `deactivate(hit.target)`

## Definition Of Done

Done when:

1. `collection(...)` exists
2. `world.cells[i]` resolves by direct collection lookup
3. collection items are normal ECS entities
4. `destroy/activate/deactivate` work on collection items
5. Pixel Flow cells are rewritten to use `collection(...)`
6. Pixel Flow uses `deactivate(hit.target)` instead of `cells[i].alive = false`
