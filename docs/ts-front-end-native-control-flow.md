## TS Front-End Direction Correction

### Decision

The TS front-end should use native JS/TS syntax for general programming constructs:

- `if`
- `for`
- arrays
- objects
- local bindings
- property assignment

It should only introduce custom 7play primitives for domain semantics:

- `entity`
- `state`
- `components`
- `events`
- `visuals`
- domain helpers such as `vec2` / `vec3`

### Why

The original goal was to stop reinventing already-solved language features.

Recent `systems` and `events` work drifted toward object-literal mini-grammars such as:

```ts
systems: {
  move: {
    if: {
      condition: ...,
      then: ...
    }
  }
}
```

That recreates control-flow syntax inside data and repeats work the TS parser and AST already handle well.

### Correct direction

Use TS control flow directly:

```ts
systems() {
  if (state.ready) {
    moveBy(vec3(1, 0, 0));
  }
}
```

or a similarly explicit helper-based form:

```ts
systems: [
  system("move", () => {
    if (state.ready) {
      moveBy(vec3(1, 0, 0));
    }
  }),
];
```

Likewise for events:

```ts
events: {
  onTick: update(() => {
    ...
  }),
  onEnterTree: enter(tree, () => {
    ...
  }),
}
```

### Implications

Keep:

- entity/object validation
- state validation
- component validation
- top-level declaration validation
- semantic validation on allowed mutation and allowed domain calls

Reconsider / redesign:

- object-literal `systems` kind validation
- object-literal `events` kind validation
- any attempt to encode `if`, `repeat`, or callback structure as data

### Immediate rule

Do not deepen object-literal system/event grammars further.

If a feature is fundamentally:

- control flow
- iteration
- local binding
- branching

prefer native TS syntax and validate it semantically over TS AST.

If a feature is fundamentally:

- gameplay domain meaning
- runtime primitive
- authoring surface ownership

it can remain a 7play primitive.

### Next step

Redesign `systems` and `events` authoring around native TS syntax plus domain helpers, then treat the current object-literal surface as temporary exploration rather than the final model.
