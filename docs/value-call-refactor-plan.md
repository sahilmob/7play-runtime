# Value Call Refactor Plan

## Goal

Replace the current scalar-only value call model with a generic value call expression that can be used anywhere an expression expects a returned value.

This keeps the language split intact:

- `System.call`: statement call for side effects
- `ValueCallExpr`: expression call for returned values

## Problem

Right now only scalar expressions can contain a value-returning call:

- `music.time()`
- `music.duration()`

That blocks natural extensions such as:

- boolean-returning calls inside `BooleanExpr`
- string-returning calls inside `StringExpr`
- vec2-returning calls inside `Vec2Expr`

It also duplicates the concept unnecessarily by treating call-returned values as a scalar-only feature.

## Target Model

Use a single expression shape:

```json
{
  "type": "call",
  "target": { "type": "binding-ref", ... },
  "args": []
}
```

And allow it in:

- `BooleanExpr`
- `ScalarExpr`
- `StringExpr`
- `Vec2Expr`

Validation resolves whether the target method returns the expected type from the binding tree.

## Implementation Steps

1. Rename the scalar-only call concept to generic `ValueCallExpr`.
2. Include `ValueCallExpr` in all expression families.
3. Replace scalar-specific validator logic with a generic value-call validator:
   - scalar usage requires `number`
   - boolean usage requires `boolean`
   - string usage requires `string`
   - vec2 usage requires `vec2`
4. Replace scalar-specific compiler handling with one shared invocation builder reused by all expression builders.
5. Keep `System.call` unchanged as the statement-side method invocation feature.

## Scope For This Slice

- Refactor the type layer to generic value calls.
- Refactor compiler and semantic validation to consume generic value calls.
- Preserve existing behavior for current numeric sound-controller methods.
- Open the door for future boolean/string/vec2-returning methods without adding per-type call nodes.

## Follow-up

After this lands, boolean-returning runtime methods can be added without another schema family or another compiler/validator branch.
