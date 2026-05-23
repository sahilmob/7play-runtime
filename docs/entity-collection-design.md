# Entity Collection Design

## Current State

`collection(...)` is implemented.

Current supported authored shape:

```ts
children: {
  cells: collection(prefabs.boardPixel, {
    from: range(35),
    with: (_item, index) => ({
      pos: vec3(...),
      goal: index % 4,
      tint: "#...",
    }),
  }),
}
```

Current supported sources:

- `from: List<Vec3>`
- `from: List<{ pos: Vec3, ...stateOverrides }>`
- `from: range(n)` or other structured list helpers
- optional `with(item, index)` mapper

Current supported access:

- `world.cells[i]`
- `world.cells[i].state.foo`
- `destroy(world.cells[i])`
- `deactivate(world.cells[i])`
- local aliasing such as:

```ts
const cell = world.cells[i];
log(cell.state.goal);
destroy(cell);
```

## What The Primitive Means

`collection(...)` is a first-class way to declare:

- many entities of one shape
- persistent entity identity by index
- normal entity lifecycle and state

It is not:

- render-only repetition
- arrays of manual render handles
- a custom collection mini-language

## Runtime Contract

Collections compile to:

- persistent ECS entities
- runtime-managed collection registry
- direct index lookup, not ECS query lookup

`world.cells[i]` means:

- collection name + index -> entity id lookup

It does not mean:

- scan ECS world
- find the ith matching entity

The runtime owns:

- collection name -> indexed entity table
- index -> entity id mapping
- collection metadata such as collection item index

## ECS Integration

Each collection item is a normal entity:

- normal components
- normal state stores
- normal raycast/input/overlap participation
- normal `destroy / activate / deactivate` lifecycle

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

## Collection Access Semantics

There are two valid layers:

1. canonical generated access

- collection index -> entity id -> canonical store

2. ergonomic wrapper access

- `world.cells[i].state.foo`

Important rule:

- wrappers are convenience only
- canonical stores are the source of truth
- generated correctness must not depend on wrapper state objects

This is now the implemented model.

## Lowering / Validation Semantics

Validation currently allows:

- `world.cells[i].state.foo`
- `const cell = world.cells[i]; cell.state.foo`
- helper calls on collection items or their local aliases

Lowering currently supports:

- direct collection access
- local aliasing of collection items
- canonical store access for reads/writes through those aliases

That means:

```ts
const cell = world.cells[0];
cell.state.goal = 3;
destroy(cell);
```

lowers as:

- entity-id local binding
- canonical store read/write
- normal lifecycle helper calls

## Pixel Flow Proof

Pixel Flow is now a real proof case for `collection(...)`.

What is already true there:

- board cells are collection-backed entities
- props are collection-backed entities
- collection mappers derive per-item data from `index`
- collection items participate in raycast as real entities

What Pixel Flow does not prove yet:

- the “inactive board slot remains visible” model

Current board hit behavior in Pixel Flow is:

- hit cell -> `destroy(...)`

That is acceptable for the current prototype, but it means the collection proof is stronger than the activation proof there.

## Definition Of Done

This primitive is effectively done as a first implementation when:

1. `collection(...)` exists
2. `world.cells[i]` resolves by direct collection lookup
3. collection items are normal ECS entities
4. `destroy / activate / deactivate` work on collection items
5. collection item aliases lower canonically
6. at least one real template proves the primitive materially improves authored structure

Current status:

- all of the above are already true
- future work, if any, is follow-up design, not initial rollout
