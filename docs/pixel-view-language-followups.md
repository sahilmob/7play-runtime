## Pixel View Language Follow-ups

### Why this exists

`pixelViewPrototype` is now exposing repetition that is unacceptable at the authoring level, even though the runtime can express it.

The problem is not lack of looping in general.  
The problem is lack of **data-driven authoring**.

### Repetition categories

#### 1. Variant dispatch

Current shape:

- `if state.goal == 0 ...`
- `if state.goal == 1 ...`
- `if state.goal == 2 ...`
- `if state.goal == 3 ...`

Used for:

- tint choice
- board target choice
- return target choice

This suggests:

- enums / symbolic variants

#### 2. Same structure, different constants

Current shape:

- 4 props
- 3 plates
- 4 board color groups

Each has the same logic shape with different values.

This suggests:

- authored data records
- iteration over authored data

#### 3. Counted rendering over fixed authored slots

Current shape:

- `if state.stock > 0 render slot0`
- `if state.stock > 1 render slot1`
- ...

Used for:

- board pixels
- rack count bars
- plate payload bars

This suggests:

- position lists
- `repeat each value, index in list`

#### 4. Path stepping

Current shape:

- `if progress == 9 -> 8`
- `if progress == 8 -> 7`
- ...

Used for:

- conveyor movement

This suggests:

- path data
- generic path traversal

### Candidate primitives

#### A. Authored lists / records

Example direction:

```txt
data propDefs [
  { color red; stock 7; home vec3(-1.08, 0.18, -3.35); }
  { color blue; stock 6; home vec3(1.08, 0.18, -3.35); }
];
```

#### B. Data iteration

Example direction:

```txt
repeat each propDef in propDefs {
  ...
};
```

Or with index:

```txt
repeat each pos, index in boardSlots {
  if state.stock > index {
    render prefab boardPixel with [pos pos;];
  };
};
```

#### C. Enums

Example direction:

```txt
enum Color [red blue green yellow];
```

Then:

```txt
state [
  Color goal red;
];
```

This should replace numeric `goal == 0/1/2/3` dispatch.

#### D. Path data + traversal

Example direction:

```txt
path conveyorPath [
  vec3(2.7, 0.02, -2.48);
  vec3(2.7, 0.02, -1.22);
  ...
];
```

Then some generic movement form should traverse that path without hand-written `progress == N` ladders.

### Recommended order

1. authored lists / records
2. `repeat each`
3. enums
4. generic path traversal

### Why this order

- lists + `repeat each` collapse the most authoring noise immediately
- enums clean up readability and dispatch next
- path traversal is valuable, but more opinionated and easier to design after the data model is stronger
