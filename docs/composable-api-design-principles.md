# Composable API Design Principles

## Goal

The language should grow in a way that makes high-level playable-ad authoring possible **without** turning the DSL into a pile of special cases.

The core idea is:

- high-level APIs should be composed from lower-level APIs
- low-level APIs should compose cleanly with one another
- modifiers should refine existing APIs instead of forcing new one-off APIs

If this holds, the language can scale in three directions at once:

- deeper primitive power
- more reusable building blocks
- more expressive high-level authoring

without collapsing into genre-specific ad-hoc syntax.

## Layer Model

The language should be designed in layers.

### Layer 1: Primitives

Primitives are the smallest useful capabilities.

Examples:

- `state`
- `visible`
- `touchStart`
- `moveBy`
- `moveTo`
- `rotateBy`
- `soundController`
- `playSoundOnce`
- `if`
- `set`

Properties of primitives:

- one clear responsibility
- minimal hidden behavior
- predictable semantics
- usable in both direct authoring and as building blocks

### Layer 2: Composition Helpers

Composition helpers are reusable patterns built from primitives.

Examples:

- `tappable`
- `collectible`
- `revealable`
- `progressGate`
- `countdown`
- `ctaTrigger`

Properties of helpers:

- lower into primitives
- reduce boilerplate
- do not invent hidden runtime semantics that primitives cannot express

### Layer 3: High-Level APIs

High-level APIs are ergonomic authoring shortcuts for repeatable playable-ad patterns.

Examples:

- tap-to-collect flow helpers
- reveal/transform helpers
- upgrade-step helpers
- CTA progression helpers

Properties of high-level APIs:

- should be justified by repeated template use
- should lower into helpers and primitives
- should not bypass the composition model

## Modifier Model

Modifiers are how behavior should be refined.

See also:

- [Modifier System Design](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/modifier-system-design.md)

Instead of inventing:

- `tappableOnce`
- `tappableWhileVisible`
- `playSoundIf`
- `moveByFast`

the preferred direction is:

- `tappable once`
- `tappable when expr`
- `playSoundOnce collect if expr`
- `moveBy vec3(...) over duration`

The modifier principle is:

- introduce a base capability first
- refine it with modifiers second
- only introduce a separate API when the modifier model is insufficient

Modifiers should be:

- declarative
- orthogonal
- reusable across multiple APIs when possible

## Required API Classification

Every new language API must be classified before implementation as one of:

- `Primitive`
- `Composition Helper`
- `High-Level API`
- `Modifier`

This classification must be explicit in the feature plan.

## Composability Checklist

Every new API must prove value through composition.

### 1. Composition Proof

Explain:

- what this API composes with
- what lower-level APIs it depends on
- what real authored combinations it enables

Minimum expectation:

- interaction with state
- interaction with events/statements
- interaction with lifecycle/visibility if relevant
- interaction with motion/audio if relevant

### 2. Lowering Proof

If the API is not a primitive, define how it lowers.

Examples:

- helper -> primitive expansion
- high-level API -> helper + primitive expansion
- modifier -> transformed base form

The lowering should be understandable and testable.

### 3. Modifier Proof

Show whether:

- the API already supports modifiers
- the API should later accept modifiers
- the API should **not** support modifiers and why

If an API is likely to fork into many variants, that is a sign the modifier model is missing.

### 4. Template Proof

Every new API must improve at least one real template by:

- enabling it
- simplifying it
- making it semantically clearer
- removing boilerplate
- improving correctness/faithfulness of the authored result

This proof must reference:

- an updated existing acceptance template, or
- a newly added realistic acceptance template

### 5. Non-Redundancy Proof

Explain why the API is not:

- a narrow one-off alias
- a genre-specific gimmick
- a duplicate of an existing primitive with a different name

## Primitive Acceptance Rules

A primitive is acceptable when:

- it expresses a broadly reusable gameplay or presentation capability
- it is not tied to one mechanic family only
- it composes cleanly with state and control flow
- it can plausibly serve both 2D and 3D, or is clearly family-specific without leaking backend detail

Examples of strong primitives:

- `visible`
- `destroy()`
- timers / elapsed values
- overlap / hit detection
- drag lifecycle

Examples of weak primitives:

- `collectScore`
- `runnerJumpPad`
- `mergeGem`

Those are usually mechanic-specific and should be helpers or high-level APIs instead.

## Helper Acceptance Rules

A helper is acceptable when:

- multiple real templates repeat the same primitive composition
- the lowered primitive form is already understood
- the helper improves readability materially
- the helper does not hide unpredictable state changes

## High-Level API Acceptance Rules

A high-level API is acceptable when:

- a repeated playable-ad family clearly benefits from it
- at least two or three realistic templates justify it
- the lower layers are already stable enough
- the API lowers cleanly into helpers/primitives

High-level APIs should come **after** strong primitive and helper evidence, not before.

## Anti-Patterns

Avoid adding APIs that:

- encode one ad concept directly as a primitive
- duplicate a primitive with tiny wording differences
- bake backend quirks into the authored surface
- cannot be explained as composition or lowering
- require new variants every time behavior changes slightly

Common warning signs:

- "we need `XButOnlyOnce`"
- "we need `YIfVisible`"
- "we need `ZForCollectAds`"

These usually indicate:

- missing modifiers
- missing helper layer
- missing lower-level primitive

## Required Feature Plan Sections

Every future feature plan should include:

### Classification

- Primitive / Helper / High-Level API / Modifier

### Composition

- what this API composes with

### Lowering

- how it expands or maps to lower layers

### Modifiers

- supported, future, or intentionally not supported

### Template Impact

- which real templates prove its value

### Non-Redundancy

- why this API deserves to exist

## Example: `visible`

### Classification

- Primitive

### Composition

- composes with `state`
- composes with `touchStart`
- composes with `if`
- composes with transform and sound feedback

### Lowering

- no lowering required as a primitive
- backends map it to runtime visibility/lifecycle behavior

### Modifiers

- current form: `visible <BooleanExpr>`
- future possible modifier-style form:
  - `visible when <BooleanExpr>`

### Template Impact

- improves `3d / tapCollectPrototype`
- collectible now disappears after collection
- authored logic and visible result now match

### Non-Redundancy

- not genre-specific
- reusable across reveal, transform, collect, branching, and CTA flows

## Strategic Outcome

If we follow this model:

- primitives stay small and durable
- helpers stay readable and reusable
- modifiers keep APIs from multiplying unnecessarily
- high-level APIs emerge from proven authoring patterns

That is the path most likely to make the language powerful **and** sustainable.
