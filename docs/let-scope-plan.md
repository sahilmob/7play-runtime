# Let Scope Plan

## Purpose

Introduce block-scoped local bindings so high-level behavior systems can normalize into a smaller core DSL without forcing every intermediate value into global entity state.

## Why This Is Needed

Some behaviors need temporary values that should not become persistent entity properties.

Examples:

- `arrow-keys-movement`
  - compute a temporary direction vector each frame
- future AI / steering logic
  - intermediate target vectors
  - temporary distances
  - boolean guard values

Trying to express all of that as only global bindings or only nested expressions becomes awkward quickly.

## First Slice

The initial `let` slice should support:

- `let`
- local binding refs
- local assignment through `set`
- local use inside expressions
- block-local scope inside:
  - entity `systems`
  - event `callbacks`
  - `if` branches

## Scope Rules

- locals are block-scoped
- a `let` is visible only to later statements in the same block
- each callback block gets its own fresh local scope
- `if` branches get their own child scope cloned from the current block scope
- locals do not escape their block
- locals do not participate in cross-entity or cross-event references

## Local Ref Shape

Use the existing binding-ref family with a local variant:

```json
{
  "type": "binding-ref",
  "localId": "direction"
}
```

For nested access:

```json
{
  "type": "binding-ref",
  "localId": "direction",
  "path": ["x"]
}
```

For method calls:

```json
{
  "type": "binding-ref",
  "localId": "direction",
  "path": [{ "type": "call", "name": "isZero" }]
}
```

## Initial Local Types

The first slice supports locals whose values resolve to:

- `boolean`
- `number`
- `string`
- `vec2`

## Initial Vec2 Local API

Local vec2s should expose enough surface for movement normalization:

- properties
  - `x`
  - `y`
- methods
  - `unit()`
  - `scale(...)`
  - `isZero()`

## First Compiler Behavior

`let` should compile directly to JS `let`:

```json
{
  "type": "let",
  "id": "direction",
  "value": { "type": "vec2", "x": 0, "y": 0 }
}
```

becomes:

```ts
let local_direction = k.vec2(0, 0);
```

Subsequent local refs in the same block resolve to that JS variable.

## First Validation Behavior

Validation should:

- ensure a local is declared before use in the same block
- ensure local refs match the declared/inferred value type
- ensure writable local `set` targets are valid
- keep scope isolated across nested blocks

## What This Unlocks Next

After the first slice is in place, the next step is to normalize `arrow-keys-movement` into:

- generated `onUpdate`
- `let direction = vec2(0, 0)`
- conditional mutation of `direction.x` / `direction.y`
- `if not direction.isZero()`
- `move(...)`

That is the first high-level system that really benefits from locals.
