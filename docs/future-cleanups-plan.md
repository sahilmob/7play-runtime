# Future Cleanups Plan

## Purpose

Track larger language and architecture cleanups that are worth doing, but are not required to keep the current compiler/schema/runtime working.

These are intentionally deferred items, not active blockers.

## 1. Unify Statement Call And Value Call

### Current State

There are two call concepts:

- `System.call`
  - statement call
  - used for side effects
- `ValueCallExpr`
  - expression call
  - used when a returned value is consumed

### Why This Exists

This split kept the initial implementation simpler:

- statements stay in `System`
- expressions stay in typed expression families

### Long-Term Direction

Unify them conceptually so `call` is fundamentally an expression, and statement calls are just expression calls whose result is ignored.

### Benefits

- one call model instead of two
- less duplication in schema/compiler/validation
- more principled statement vs expression design

### Cost

This requires a larger refactor of:

- callback/system statement modeling
- statement vs expression boundaries
- compiler dispatch
- semantic validation entry points

### Suggested Future Approach

1. Introduce a `Statement` layer explicitly.
2. Make `call` a value expression first.
3. Allow expression statements where the result is discarded.
4. Migrate `System.call` to the unified model.

## 2. Revisit Statement vs Expression Boundaries

### Current State

The language currently separates:

- `System` for executable statements
- typed expression families for values

This is good enough, but some constructs are starting to blur the line:

- `call`
- `if`
- future looping/macro constructs

### Future Goal

Define the language more explicitly as:

- expressions
- statements
- declaration/config nodes

This should make the compiler easier to extend without accumulating one-off categories.

## 3. Reduce Template Repetition

### Current State

Some demo templates are repetitive by necessity, especially:

- piano key handlers in `audioPlaying`

### Future Direction

If the repo eventually wants authoring ergonomics beyond plain JSON, consider one of:

- demo-layer template expansion helpers
- compile-time macros
- a small declarative iteration feature

This should only be done if it solves multiple cases, not just the piano example.

## 4. Continue Tightening Runtime API Modeling

### Current State

Some binding surfaces are intentionally conservative or partially known.

Examples:

- shape component runtime mutability
- sound controller method/property coverage
- future value-returning method types

### Future Direction

As runtime APIs are verified, keep improving:

- binding tree return types
- writable-path modeling
- method argument modeling

without inventing APIs that KAPLAY does not actually expose.

## 5. Optional Demo/Bundle Cleanup

### Current State

The demo build still emits a large chunk-size warning.

### Future Direction

This is not a correctness issue, but later cleanup could include:

- code splitting
- reducing generated payload size
- isolating heavier editor/runtime pieces

## Priority

If these cleanups are revisited, the best order is likely:

1. statement/expression architecture cleanup
2. call unification
3. runtime API modeling improvements
4. template ergonomics/macros
5. bundle-size/demo cleanup
