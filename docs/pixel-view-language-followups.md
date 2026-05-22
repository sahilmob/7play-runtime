## Pixel View Language Follow-ups

### Why this exists

`pixelFlowPrototype` is now stressing the TS-native DSL in ways that are useful for primitive design.

The problem is not lack of control flow.

We already chose to rely on normal TS for:

- `if`
- `for`
- `const`
- arrays / objects once we expose them cleanly

The real gap is **authored data ergonomics**.

## Pressure Categories

### 1. Variant dispatch

Current pressure:

- goal/color variant switching
- board target switching
- return target switching

Today this often turns into integer dispatch or repeated `if/else`.

What this suggests:

- symbolic constants or enum-like authored variants
- at minimum, better named data records instead of raw numeric ladders

### 2. Same structure, different constants

Current pressure:

- four props
- three plates
- many conveyor slots
- many pixel slots

Each has the same logic shape with different values.

What this suggests:

- authored arrays / records
- data-first iteration inside systems

### 3. Counted rendering over fixed slots

Current pressure:

- render slot 0 if count > 0
- render slot 1 if count > 1
- render slot 2 if count > 2

Used for:

- prop count display
- rack occupancy
- plate payload display

What this suggests:

- lists of positions
- normal `for...of` iteration with index access

The direction should stay:

- TS loops
- helper-produced position arrays
- `render(...)`

not a dedicated repeated-render language surface

### 4. Path stepping

Current pressure:

- conveyor progress through a discrete slot sequence

What this suggests:

- authored path arrays
- reusable traversal logic later

But this should come after better authored data primitives.

## Recommended Language Direction

### A. Authored arrays / records

Example direction:

```ts
const boardDefs = [
  {
    name: "boardRed",
    tint: "#ea6658",
    stock: 7,
    home: vec3(-3.15, 0.18, -2.85),
    origin: vec3(0.34, 0.18, 1.4),
  },
  {
    name: "boardBlue",
    tint: "#5f84f2",
    stock: 6,
    home: vec3(3.15, 0.18, -2.85),
    origin: vec3(-1.46, 0.18, 1.4),
  },
];
```

This is the biggest immediate win.

### B. Iteration over authored data

Example direction:

```ts
systems: {
  renderBoards() {
    for (const def of boardDefs) {
      const slots = gridPositions({
        origin: def.origin,
        cols: 3,
        rows: 3,
        step: vec3(0.56, 0, -0.56),
      });

      for (const [index, pos] of slots.entries()) {
        if (state.stock > index) {
          render(boardPixel, {
            pos: { pos },
            tint: { color: def.tint },
          });
        }
      }
    }
  },
}
```

The important point is:

- keep normal TS loops
- improve the data model they iterate over

### C. Symbolic variants

Eventually Pixel View likely wants:

- goal/color tags
- cleaner authored symbolic state

Possible direction later:

```ts
const Goal = {
  red: "red",
  blue: "blue",
  green: "green",
  yellow: "yellow",
} as const;
```

Whether this becomes true first-class enum syntax should depend on broader reuse.

### D. Path data

Example direction:

```ts
const conveyorStops = [
  vec3(-4.2, 0.18, 3.1),
  vec3(-4.2, 0.18, 1.9),
  vec3(-4.2, 0.18, 0.7),
  vec3(-4.2, 0.18, -0.5),
  vec3(-4.2, 0.18, -1.7),
  vec3(-2.8, 0.18, -2.8),
  vec3(-1.2, 0.18, -2.8),
  vec3(0.4, 0.18, -2.8),
  vec3(2.0, 0.18, -2.8),
  vec3(3.6, 0.18, -2.8),
  vec3(4.8, 0.18, -1.7),
  vec3(4.8, 0.18, -0.5),
  vec3(4.8, 0.18, 0.7),
  vec3(4.8, 0.18, 1.9),
  vec3(4.8, 0.18, 3.1),
];
```

Then traversal helpers can be considered later if hand-written progression remains too noisy.

## Recommended Order

1. authored arrays / records
2. stronger use of TS iteration over those records
3. symbolic variants
4. path traversal helpers only if still needed

## What Not To Do

Do not respond to Pixel View by adding:

- `pixelBoard(...)`
- `conveyor(...)`
- `propRack(...)`
- family-specific queue helpers
- family-specific pop/match helpers

Those are implementation conveniences, not good language primitives yet.
