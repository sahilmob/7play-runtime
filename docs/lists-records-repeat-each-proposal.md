## Lists, Records, and `repeat each`

### Goal

Add the smallest authoring features that make data-driven repetition possible without replacing the current `repeat count ...` model.

The target is:

- keep existing counted repeat
- add iterable authored data
- add iteration over that data

## Proposed surface

### 1. Lists

Example:

```txt
positions boardBlueSlots [
  vec3(-1.4, 0, 1.4);
  vec3(-0.84, 0, 1.4);
  vec3(-0.28, 0, 1.4);
];
```

First pass constraints:

- homogeneous values only
- element types can be:
  - scalar
  - string
  - boolean
  - vec2 / vec3
  - enum values later

### 2. Records

Example:

```txt
records propDefs [
  { goal 0; tint "#ea6658"; stock 7; home vec3(-1.08, 0.18, -3.35); }
  { goal 1; tint "#5f84f2"; stock 6; home vec3(1.08, 0.18, -3.35); }
  { goal 2; tint "#42b86c"; stock 5; home vec3(-1.08, 0.18, -4.15); }
  { goal 3; tint "#f1c94c"; stock 8; home vec3(1.08, 0.18, -4.15); }
];
```

First pass constraints:

- all records in the collection must have the same fields
- values can use the same value kinds as lists
- records are static authored data, not mutable runtime state

### 3. `repeat each`

Example over values:

```txt
repeat each pos, index in boardBlueSlots {
  if state.stock > index {
    render prefab boardPixel with [pos pos; tint "#5f84f2";];
  };
};
```

Example over records:

```txt
repeat each propDef in propDefs {
  render prefab rackToken with [
    pos propDef.home;
    tint propDef.tint;
  ];
};
```

Example over records with index:

```txt
repeat each propDef, index in propDefs {
  ...
};
```

## Semantics

### Lists and records are authored constants

They are:

- available during lowering/codegen
- readable in expressions
- not writable with `set`
- not runtime ECS state

This keeps the feature small and predictable.

### `repeat each` is still a repeat form

This is an extension of the current repetition model, not a new execution model.

Conceptually:

- `repeat count N as index` iterates over integers
- `repeat each item in list` iterates over authored values

### Loop bindings

Inside `repeat each`:

- item binding is local to the body
- optional index binding is local to the body

Example:

```txt
repeat each slot, index in slots {
  ...
};
```

Bindings:

- `slot`
- `index`

## Why this helps immediately

### Board slots

Current authored shape:

- one `if state.stock > N` per pixel slot

With lists:

```txt
positions boardBlueSlots [
  vec3(-1.4, 0, 1.4);
  vec3(-0.84, 0, 1.4);
  vec3(-0.28, 0, 1.4);
  ...
];

repeat each pos, index in boardBlueSlots {
  if state.stock > index {
    render prefab boardPixel with [pos pos; tint "#5f84f2";];
  };
};
```

### Props

Current authored shape:

- four nearly identical entities

With records, we could at least drive repeated visuals/spawns/projections from data immediately, and later decide whether entities themselves should support data-driven instantiation.

## What this does not solve yet

- enum readability for `goal == 0/1/2/3`
- generic path traversal
- full entity-family generation from data

Those should remain separate follow-ups.

## Recommended first implementation scope

1. list declarations
2. record collection declarations
3. `repeat each item in collection`
4. optional `, index`
5. expression access:
   - `item.field`
   - direct item use for primitive/vec values

## Deliberate non-goals for first pass

- nested records/lists
- mutable collections
- runtime collection construction
- filtering/mapping syntax
- full query language

Keep the first version static and authored.
