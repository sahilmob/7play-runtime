# Template-Driven Language Validation

## Goal

Define how the language proves that a new feature is valuable.

The rule is:

- a language feature is not justified only by parser correctness
- it is justified when it improves real playable-ad authoring

So every meaningful language addition should be validated against realistic templates, not only unit tests.

## Why This Is Needed

We already have:

- grammar tests
- validation tests
- generation tests
- demo previews

Those prove:

- the language parses
- the compiler works
- the runtime path is viable

But they do **not** automatically prove:

- the feature improves authoring
- the feature helps express real playable-ad families
- the language is getting more useful rather than just larger

So we need a stronger product-facing proof layer.

## Core Rule

Every new primitive, helper, or high-level API should satisfy at least one of:

1. it improves an existing realistic template
2. it enables a new realistic template
3. it simplifies or clarifies a repeated pattern across multiple templates

If it does none of these, it should usually not be added yet.

This rule should now be read together with:

- [Composable API Design Principles](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/composable-api-design-principles.md)

Template proof is necessary, but not sufficient. A feature should also prove:

- what layer it belongs to
- how it composes
- how it lowers if it is not a primitive
- whether modifiers are the right refinement mechanism
- why it is not redundant

## What Counts as a Template

A template is not just a syntax example.

A valid acceptance template should:

- look like a believable playable ad
- represent a recognizable interaction family
- exercise a real interaction loop
- use real-ish assets or plausible placeholders
- be runnable through the demo or compiler path

Bad templates:

- isolated one-line syntax snippets
- mechanics with no ad-like loop
- engine demos that are not playable-ad shaped

Good templates:

- tap-to-collect
- drag-to-place
- reveal/fix
- lane-runner beat
- timed reward tap
- choice/branch ad

## Template Roles

We should treat templates as a structured suite with three roles.

### 1. Acceptance Templates

Purpose:

- prove end-to-end authoring value

Requirements:

- realistic interaction
- meaningful state changes
- feedback
- asset usage
- compile/generate cleanly

These are the most important ones for feature justification.

### 2. Pattern Templates

Purpose:

- isolate a mechanic family or reusable authoring pattern

Examples:

- targeted tap
- state-driven visibility
- repeated collect loop
- drag target snap

These are smaller than acceptance templates, but still product-shaped.

### 3. Syntax / Regression Templates

Purpose:

- lock in tricky language patterns

Examples:

- nested refs
- state-driven string composition
- event + state + helper interaction

These are closer to tests, but still written as authored programs.

## Proof Requirements for New Features

When adding a feature, we should explicitly answer:

1. Which template does this improve?
2. How does it improve it?
3. Is the improvement one of:
   - shorter
   - clearer
   - safer
   - less repetitive
   - enables a missing interaction
4. Could the same result already be expressed cleanly with existing language surface?
5. Does this improvement help one template only, or a family of templates?

In addition, every feature plan should explicitly include:

- `Classification`
- `Composition`
- `Lowering`
- `Modifiers`
- `Template Impact`
- `Non-Redundancy`

## Evidence Types

A feature can prove value in one or more of these ways.

### A. Boilerplate Reduction

Examples:

- fewer repeated systems
- fewer manual state flags
- less explicit wiring

### B. Semantic Clarity

Examples:

- intent is more obvious
- less hidden runtime knowledge needed
- fewer backend-shaped workarounds

### C. New Capability

Examples:

- template could not be expressed before
- interaction family was awkward or impossible before

### D. Reuse Across Families

Examples:

- same primitive improves 2D and 3D templates
- same helper improves tap/reveal/choice families

## Template Metadata

Every acceptance template should be classifiable with a consistent metadata shape.

Recommended fields:

- `id`
- `title`
- `dimension`
  - `2d`
  - `3d`
- `family`
  - tap
  - drag
  - swipe
  - reveal
  - runner
  - choice
  - timing
- `loopShape`
  - one-step
  - repeated
  - multi-phase
  - scripted
- `coreMechanics`
- `requiredPrimitives`
- `status`
  - prototype
  - acceptance
  - target

This metadata can live in docs first and later in code if needed.

## Recommended Template Matrix

We should maintain a matrix of realistic playable-ad templates, not just one demo per dimension.

This matrix is also where composability should be proven in practice. A strong feature should ideally:

- improve one existing acceptance template immediately
- generalize to another template family
- and, when possible, carry across both 2D and 3D over time

## 2D Acceptance Templates

### A. Tap / Collect

Purpose:

- basic state + feedback + lifecycle

### B. Drag / Place

Purpose:

- drag target / placement correctness / reveal

### C. Reveal / Fix

Purpose:

- state-driven visibility and staged scene change

### D. Lane Runner Beat

Purpose:

- repeated motion + avoidance + collection

## 3D Acceptance Templates

### A. Tap / Collect

Purpose:

- targeted tap + state + transform feedback + audio

Current status:

- already exists as the first real 3D acceptance sample

### B. Reveal / Transform

Purpose:

- staged visibility / before-after transformation

### C. Choice / Branch

Purpose:

- option selection and branch feedback

### D. Timed Reward Beat

Purpose:

- timer/state/feedback loop

## Pattern Template Candidates

These sit below acceptance templates but above pure syntax tests.

- state-driven visibility
- state-driven CTA reveal
- repeatable tap target
- collectible with score
- drag to slot
- phase transition flow
- timed success window

## Feature Validation Workflow

For every new feature:

1. classify the feature
   - primitive
   - helper
   - high-level API
   - modifier
2. explain composition
   - what it composes with
   - what lower-level APIs it depends on
3. explain lowering
   - if it is not a primitive
4. explain modifier story
   - current, future, or intentionally unsupported
5. identify target template(s)
6. define expected improvement before implementation
7. implement feature
8. update template(s)
9. compare:
   - before
   - after
10. record whether the feature:

- reduced boilerplate
- improved clarity
- unlocked a family

## Documentation Requirement

Every language feature plan should include a short section:

- `Classification`
- `Composition`
- `Lowering`
- `Modifiers`
- `Template Impact`
- `Non-Redundancy`

Those sections should name:

- which existing template improves
- or which new template becomes viable

If no template impact can be named, the feature should usually be deferred.

## Recommended Acceptance Rule

A feature is ready to merge when:

- grammar / validation / generation tests pass
- at least one template is updated or added
- the updated template is more realistic or cleaner than before
- the improvement is described explicitly in the feature note or plan

## What We Should Avoid

### Avoid engine-led growth

Do not add a feature only because:

- KAPLAY exposes it
- Three.js + bitECS exposes it
- it seems "generally useful"

without template proof.

### Avoid toy-template justification

Do not justify a feature with:

- a tiny isolated snippet
- a contrived sample with no ad-like loop

### Avoid one-off mechanics with no family

If a mechanic helps only one bespoke sample and does not generalize to a family, it probably should stay out of the language for now.

## Immediate Next Use

This process should be applied starting with the next primitive candidate:

- `visible`

Before implementing `visible`, we should be able to say:

- which template gets better
- how it gets better
- why this matters across multiple ad families

Most likely proof:

- 3D tap/collect gets a clearer "collected item disappears" behavior
- future reveal/fix template also benefits immediately

That is exactly the kind of cross-template proof we want.
