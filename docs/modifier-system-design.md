# Modifier System Design

## Goal

Define a general modifier model for the language so we can support forms like:

- `visible when time < 2`
- `tappable once`
- `tappable when !state.locked`
- `playSoundOnce collect if !state.muted`
- `moveBy vec3(0, 1, 0) over 0.3`

without inventing unrelated syntax for each API.

The key rule is:

- modifiers should be a **shared language pattern**
- not a one-off embellishment for a single primitive

## Why This Matters

Right now some APIs already accept expressions directly:

- `visible !state.collected`
- `if time > 1`

That is good and should remain valid.

But if we want richer refinement forms across many APIs, we need a consistent modifier model instead of:

- `visible when ...`
- `playSoundIf ...`
- `moveByOver ...`
- `tappableOnce`

Those kinds of variants would fragment the language quickly.

## Design Principles

### 1. Base Form First

Every API should have a clear base form before modifiers are added.

Examples:

- `visible <BooleanExpr>`
- `moveBy <VecExpr>`
- `playSoundOnce <SoundRef>`

If the base form is not strong on its own, modifiers will only hide the weakness.

### 2. Modifiers Refine, They Do Not Replace

Modifiers should refine an existing meaning.

Good:

- `visible when <BooleanExpr>`
- `tappable once`
- `moveBy <VecExpr> over <ScalarExpr>`

Bad:

- a modifier that secretly changes the API into a different concept

### 3. Modifiers Should Generalize Across APIs

A modifier keyword should only exist if it applies to multiple APIs or can clearly do so later.

Examples of good shared modifier candidates:

- `when`
- `once`
- `over`
- `after`
- `until`

Examples of weak candidates:

- a keyword useful for only one primitive family

### 4. Modifiers Should Lower Cleanly

Every modifier should have a clear lowering story.

Examples:

- `when expr`
  - guarded execution / guarded activation
- `once`
  - one-shot stateful gating
- `over duration`
  - time-based interpolation helper

If lowering is unclear, the modifier is probably premature.

## Modifier Categories

We should think of modifiers in categories.

### A. Condition Modifiers

Purpose:

- activate behavior only when a condition holds

Examples:

- `visible when time < 2`
- `tappable when !state.locked`
- `playSoundOnce collect if !state.muted`

Candidate shared keywords:

- `when`
- `if`

Recommendation:

- standardize on **one**
- prefer `when` for declarative capability refinement
- keep `if` for statement control flow

So:

- `visible when expr`
- `tappable when expr`

and separately:

- `if expr { ... }`

This is cleaner.

### B. Cardinality / Lifetime Modifiers

Purpose:

- control how many times behavior can occur

Examples:

- `tappable once`
- `rewardTrigger once`
- `soundController persist`

Candidate shared keywords:

- `once`
- `persist`
- `repeat`

Recommendation:

- start with `once` only when a helper actually needs it

### C. Time Modifiers

Purpose:

- refine behavior by duration, delay, or deadline

Examples:

- `moveBy vec3(...) over 0.3`
- `show after 1`
- `cta visible until time > 5`

Candidate shared keywords:

- `over`
- `after`
- `until`

Recommendation:

- introduce these only after the base `time` primitive proves real template value

### D. Policy Modifiers

Purpose:

- refine how a behavior should execute

Examples:

- `snap strict`
- `drag axis x`
- `follow smooth`

These are useful later, but they should come after condition/time modifiers because they are more domain-specific.

## Suggested Syntax Direction

There are two realistic models.

### Option 1. Postfix keyword modifiers

Examples:

- `visible when time < 2`
- `moveBy vec3(0, 1, 0) over 0.3`
- `tappable once`

Pros:

- readable
- DSL-like
- clearly layered

Cons:

- needs careful grammar design
- modifier ordering rules matter

### Option 2. Keep base expression forms until needed

Examples:

- `visible time < 2`
- `if time > 2 { ... }`

Pros:

- smallest grammar
- immediate utility

Cons:

- less explicit modifier system
- harder to extend consistently later

## Recommended Path

Use a staged approach.

### Stage 1. Keep current base forms

Do not retrofit modifier syntax everywhere immediately.

So today:

- keep `visible <BooleanExpr>`
- keep statement `if`
- keep direct expression-based composition

This avoids gratuitous churn.

### Stage 2. Introduce one general condition modifier

The first general modifier should be:

- `when`

But only once we have at least two or three APIs that clearly benefit from it.

Good threshold examples:

- `visible when expr`
- future `tappable when expr`
- future `draggable when expr`

At that point, `when` stops being a visibility tweak and becomes a real language feature.

### Stage 3. Introduce time modifiers only after `time` proves itself

Once `time` is used meaningfully across templates, evaluate:

- `over`
- `after`
- `until`

These should probably first appear on helpers or motion-like APIs rather than everywhere.

## First Modifier Candidate

The first modifier candidate should be:

- `when`

Why:

- broadly reusable
- aligns with declarative capability gating
- separates capability refinement from statement control flow
- avoids overloading `if`

Example future forms:

- `visible when time < 2`
- `tappable when !state.locked`
- `collectible when state.active`

## Interaction With Existing Syntax

Important rule:

- introducing `when` should not force rewriting existing valid base forms immediately

That means this should be allowed during transition:

- `visible time < 2`
- `visible when time < 2`

Then later we can decide:

- keep both permanently
- or standardize on modifier form for certain APIs

Recommendation:

- keep both if the grammar remains clean
- prefer modifier form in docs once the system is official

## Proof Requirements

Before implementing the modifier system, we should prove:

### Classification

- `Modifier`

### Composition

- applies to multiple APIs

### Lowering

- for `when`, lowers to guarded activation/behavior

### Template Impact

- improves at least two realistic templates or one template plus one near-term helper target

### Non-Redundancy

- not just a readability synonym for one primitive

## Recommendation

Do **not** implement modifier grammar yet.

The right next move is:

1. keep building primitives and a few helpers
2. watch for repeated gated forms
3. when at least 2-3 APIs clearly want the same refinement shape, introduce:
   - `when`

So the modifier system should be treated as a near-future language phase, not an immediate patch.
