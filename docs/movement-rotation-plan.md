# Movement And Rotation Plan

## Goals

- Support movement and rotation in the declarative schema.
- Allow the same behavior primitives to be used:
  - as automatic behavior
  - inside events
  - as building blocks for higher-level presets
- Keep the runtime model aligned with KAPLAY semantics.

## Design Direction

Use a layered design:

1. state components
2. primitive actions
3. reusable behaviors
4. presets / macros

This keeps the low-level execution model generic while still allowing ergonomic
high-level systems later such as `ArrowKeysMovement` or `JoystickMovement`.

## State Model

### Position

Position is already modeled through the `pos` component and should use a shared
`Vec2` schema type.

### Rotation

Rotation should be modeled through a `rotate` component that stores the initial
angle:

```json
{
  "type": "rotate",
  "angle": 0
}
```

This exposes the runtime `angle` property.

### Movement Speed

Prefer:

- scalar `speed`
- plus a `Vec2` direction or velocity

instead of separate `speedX` and `speedY`.

Why:

- scalar speed maps well to character movement
- direction and speed compose cleanly
- it avoids baking axis-specific assumptions into the base model

For automatic motion, a `velocity: Vec2` shape is a better future primitive than
`speedX` / `speedY`.

### Declarative Movement State

Movement-related runtime state should be modeled explicitly as components:

- `dir: Vec2`
- `velocity: Vec2`
- `speed: number`

That keeps movement state addressable through typed binding refs and reusable by:

- `set`
- `move`
- `constant-velocity`
- `arrow-keys-movement`
- future higher-level presets

Example:

```json
{
  "components": [
    { "type": "dir", "dir": { "x": 0, "y": 0 } },
    { "type": "speed", "speed": 200 },
    { "type": "velocity", "velocity": { "x": 0, "y": 0 } }
  ]
}
```

## Primitive Actions

Phase 1 adds low-level actions only.

### `move`

Move a target entity by a vector value.

Candidate shape:

```json
{
  "type": "move",
  "entityId": "player",
  "by": { "x": 100, "y": 0 }
}
```

The `by` field can later be extended to also accept binding refs.

This maps to:

```ts
entity.move(vec2(...))
```

`move` should be the low-level primitive and mean "apply this exact delta this
frame" should be avoided here, because KAPLAY `move(...)` already handles time
scaling internally. So `move` should be treated as a velocity-style primitive.

### `set`

Assign a scalar or vec2 expression into a writable binding property.

Candidate shapes:

```json
{
  "type": "set",
  "target": {
    "type": "binding-ref",
    "entityId": "player",
    "path": ["angle"]
  },
  "value": 0
}
```

```json
{
  "type": "set",
  "target": {
    "type": "binding-ref",
    "entityId": "player",
    "path": ["pos"]
  },
  "value": {
    "type": "vec2",
    "x": 100,
    "y": 200
  }
}
```

This is the generic mutation primitive that lets the expression layer update
runtime state directly instead of only feeding specialized systems.

### `rotate`

Increment a target entity angle.

Candidate shape:

```json
{
  "type": "rotate",
  "entityId": "spinner",
  "by": 100
}
```

This maps to:

```ts
entity.angle = entity.angle + by * dt();
```

This is intentionally an action, not a component.

Time should be explicit at the expression level. So the primitive `rotate`
action should mean:

```ts
entity.angle = entity.angle + by;
```

If frame-rate independent rotation is needed, the caller should provide it:

```json
{
  "type": "rotate",
  "entityId": "spinner",
  "by": {
    "type": "mul",
    "left": 90,
    "right": { "type": "dt" }
  }
}
```

## Validation Rules

Phase 1 validation should ensure:

- `move.entityId` exists
- `rotate.entityId` exists
- `move` target exposes `move()`
- `rotate` target exposes `angle`

This should be inferred from the entity component set, not just from global
schema shape.

## Binding Model

Keep the current binding model:

- ids remain globally unique
- binding refs are stable by id
- no parent-prefixed ids

The existing binding capability tree should be extended so components can expose
runtime properties and methods:

- `pos` exposes:
  - property `pos`
  - method `move`
- `rotate` exposes:
  - property `angle`
- all entities expose:
  - method `destroy`

## Phase 1 Scope

- shared `Vec2` and `Anchor` schema types
- `rotate` component
- `move` primitive action
- `rotate` primitive action
- compiler support
- validation support

## Out Of Scope For Phase 1

- input conditions
- `ArrowKeysMovement`
- `JoystickMovement`
- expression AST
- state mutation primitives like generic `set`
- velocity/direction state components

## Phase 2

After Phase 1 is stable:

- add input-aware low-level primitives
- add expression values
- add presets:
  - `ArrowKeysMovement`
  - `JoystickMovement`
  - `Spin`
  - `ConstantVelocity`

## Phase 2 Slice 1

Start with the smallest useful expansion on top of Phase 1:

- add `onKeyDown`
- add preset systems that register their own update behavior:
  - `arrow-keys-movement`
  - `spin`
  - `constant-velocity`

These should compile to the existing low-level runtime model instead of
introducing a full expression AST immediately.

### `spin`

```json
{
  "type": "spin",
  "entityId": "enemy",
  "speed": 90
}
```

Maps to a per-frame angle increment using `dt()`.

`spin` remains a preset over the lower-level rotation model:

```ts
entity.angle = entity.angle + speed * dt();
```

### `constant-velocity`

```json
{
  "type": "constant-velocity",
  "entityId": "enemy",
  "velocity": { "x": 120, "y": 0 }
}
```

Maps to a `move(...)` call.

`constant-velocity` should remain a preset over the lower-level move model:

```ts
entity.move(velocity);
```

### `arrow-keys-movement`

```json
{
  "type": "arrow-keys-movement",
  "entityId": "player",
  "speed": 200
}
```

Maps to a per-frame direction vector built from the arrow keys and normalized
before movement.

`arrow-keys-movement` should also remain a preset over the lower-level move
model:

```ts
entity.move(direction.unit().scale(speed));
```

### Deferred

Keep these for a later Phase 2 slice:

- `JoystickMovement`
- generic mutation systems like `set`

## Phase 2 Slice 2

Add an expression-value layer for scalar and vector inputs without introducing a
fully recursive AST yet.

### Scalar expressions

- numbers
- binding refs that resolve to numbers
- `dt`
- `add(left, right)`
- `sub(left, right)`
- `mul(left, right)`
- `div(left, right)`

### Vec2 expressions

- vec2 literals
- binding refs that resolve to vec2 values
- `vec2(x, y)` constructor expressions
- `unit(value)`
- `scale(value, by)`

This is enough to express useful runtime values like:

```json
{
  "type": "scale",
  "value": {
    "type": "unit",
    "value": {
      "type": "binding-ref",
      "entityId": "player",
      "path": ["pos"]
    }
  },
  "by": 120
}
```

Initial targets for the expression layer:

- `move.by`
- `rotate.by`
- `constant-velocity.velocity`
- `spin.speed`
- `arrow-keys-movement.speed`
- `debug-log.args`

### Built-in Time

Support delta time as a first-class scalar expression:

```json
{ "type": "dt" }
```

This keeps frame-rate independent motion explicit in the declarative model
instead of only being hardcoded into specific systems.

### Scalar Arithmetic

Support recursive scalar arithmetic as object expressions:

```json
{
  "type": "mul",
  "left": 90,
  "right": 2
}
```

These operators should work anywhere a scalar expression is accepted.
