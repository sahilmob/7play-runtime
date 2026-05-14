# Playable-Ad Language Strategy

## Goal

Guide the next language phase by classifying playable ads in a way that helps us decide:

- which new primitives belong in shared language layers
- which concepts belong in `7play-2d` / `7play-3d`
- which concepts deserve higher-level playable-ad APIs
- which features are too genre-specific to add as first-class language surface

This document is meant to drive prioritization, not just collect ideas.

## Core Principle

The language should optimize for:

- repeatable playable-ad interaction families
- reusable mechanic patterns
- common ad-loop structure
- builder-friendly authoring categories

It should not optimize for:

- full game-engine coverage
- one-off bespoke mechanics
- backend API exposure for its own sake

This strategy should now be read together with:

- [Composable API Design Principles](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/docs/composable-api-design-principles.md)

That means the strategy is not only about which mechanic families matter. It is also about how language surface should emerge:

- primitives first
- helpers through repeated composition
- high-level APIs through proven lowering
- modifiers instead of endless API variants where possible

The right question is not:

- "What can KAPLAY or Three.js + bitECS do?"

The right question is:

- "What recurring playable-ad patterns do authors need to express quickly and safely?"

## Strategy Model

We should classify the domain along five layers:

1. ad family
2. loop structure
3. mechanic primitives
4. presentation/feedback attributes
5. abstraction level

That gives us a stable way to decide whether something should become:

- a primitive
- a reusable helper
- a high-level DSL construct
- a modifier

## Classification Axes

## 1. Ad Family

This is the highest-level interaction category the ad belongs to.

These are not strict game genres. They are authoring families.

### A. Tap / Trigger Family

Single tap or repeated tap drives the experience.

Examples:

- tap-to-collect
- tap-to-break
- tap-to-open
- tap-to-upgrade
- tap-to-attack
- tap-to-reveal

Shared needs:

- tap targeting
- one-shot vs repeatable interaction
- reward feedback
- visibility/lifecycle control
- progress/score state

### B. Drag / Place Family

User drags objects to targets, paths, or zones.

Examples:

- drag item into slot
- drag correct tool to target
- drag to connect path
- drag-to-sort

Shared needs:

- selectable/draggable target model
- hover/overlap validation
- snap-to-target behavior
- placement correctness feedback
- zone/state transitions

### C. Swipe / Direction Family

User swipes to move, rotate, dodge, or choose.

Examples:

- swipe character lanes
- swipe cards
- swipe to rotate object
- swipe to cut / slash

Shared needs:

- gesture detection
- direction interpretation
- lane/axis/path helpers
- momentum or discrete step movement

### D. Hold / Aim / Release Family

User presses, holds, adjusts, then releases.

Examples:

- pull-and-release launcher
- aim-and-fire
- charge mechanic
- hold-to-fill / power-up

Shared needs:

- press-start / press-end events
- accumulated input duration
- aim vector / direction helper
- release-triggered action

### E. Merge / Combine Family

User combines entities to create a stronger/better one.

Examples:

- merge identical units
- combine resources
- fuse objects

Shared needs:

- matching/grouping logic
- replacement/spawn/removal
- upgrade state
- chain feedback

### F. Runner / Avoid Family

Continuous forward or scripted motion with player reaction.

Examples:

- endless-runner beat
- dodge obstacles
- collect on path
- lane switching

Shared needs:

- path/lane abstraction
- timed obstacle spawning
- collision / overlap triggers
- progress meter

### G. Reveal / Transform Family

Interaction changes the visible state of the world or object.

Examples:

- before/after makeover
- restore/fix object
- peel/reveal
- hidden reward

Shared needs:

- visibility toggles
- staged state
- transformation feedback
- condition-driven visual swaps

### H. Choice / Branch Family

User makes one or more explicit selections.

Examples:

- choose one of two upgrades
- pick route
- answer / match choice
- CTA-style decision moment

Shared needs:

- option groups
- selection state
- mutually exclusive transitions
- branch-specific messaging

### I. Timing / Rhythm Family

Success depends on tapping or acting at the right moment.

Examples:

- perfect hit
- timing bar
- stop-the-spinner
- charge release window

Shared needs:

- timer/state progression
- threshold checking
- success window logic
- near-miss / perfect feedback

## 2. Loop Structure

This classifies the ad by its progression shape rather than its interaction type.

### A. One-Step Payoff

One interaction, one immediate reward.

Examples:

- tap once to pop reward
- drag correct piece once

Language implications:

- minimal state
- strong feedback primitives matter more than deep systems

### B. Repeated Micro Loop

Same action repeats several times with accumulating payoff.

Examples:

- collect multiple items
- repeated taps to break object
- repeated lane dodges

Language implications:

- persistent state
- counters
- repeatable entity lifecycle
- progress feedback

### C. Multi-Phase Sequence

The ad changes mode over time.

Examples:

- reveal, then collect, then CTA
- choose tool, then use tool, then reward

Language implications:

- explicit state transitions
- phase/state-machine-friendly structure
- gated event availability

### D. Scripted Funnel

A narrow curated path with limited branching.

Examples:

- tutorial-like ad
- heavily staged fake gameplay beat

Language implications:

- high-level sequencing APIs may be more valuable than low-level physics

### E. Sandbox-Lite

Small freeform interaction space within ad constraints.

Examples:

- rotate/explore object
- drag around a scene
- choose multiple interactions before CTA

Language implications:

- richer interaction primitives
- more generic lifecycle/state support

## 3. Mechanic Primitive Categories

These are the reusable mechanic groups that can justify shared language support.

## Input Primitives

- tap
- tap target
- double tap
- hold start / end
- drag start / move / end
- swipe
- pointer hover / overlap
- keyboard-like debug/dev input

Likely language level:

- primitive

## Spatial Primitives

- move by
- move to
- rotate by
- scale change
- path / lane movement
- snap to target
- follow target
- orbit / face target

Likely language level:

- primitive or mid-level helper

## State Primitives

- persistent bindings
- booleans / counters / strings
- timers
- cooldowns
- phases
- flags like selected / collected / completed

Likely language level:

- primitive

## Lifecycle Primitives

- visible / hidden
- enabled / disabled
- spawn
- destroy
- replace / upgrade
- reset

Likely language level:

- primitive

## Interaction Result Primitives

- score increment
- success / fail
- unlock
- reward reveal
- upgrade
- combo / streak

Likely language level:

- mostly mid-level helper

Reason:

- many of these should compile down to state + lifecycle + feedback

## Trigger / Rule Primitives

- if condition
- threshold reached
- overlap entered
- timer elapsed
- all targets filled
- enough score / taps

Likely language level:

- primitive plus helper predicates

## Feedback Primitives

- sound play / loop / stop
- text change
- visibility change
- scale bounce
- rotation pulse
- color/material swap
- particle burst later
- screen shake later

Likely language level:

- primitive for audio/visibility/transforms
- helper for compound feedback presets

## CTA / Conversion Primitives

- CTA visible
- CTA enabled
- CTA trigger conditions
- end-state messaging

Likely language level:

- high-level playable-ad layer, not engine-family layer

## 4. Presentation / Feedback Attributes

These help group ads that look similar even if the core mechanic differs.

### A. Feedback Density

- low
- medium
- high

Examples:

- low: quiet reveal ad
- high: rapid tap reward burst

Why it matters:

- helps decide if helper APIs for compound feedback are needed

### B. Progression Visibility

- hidden
- partially visible
- explicit progress bar / counter / goal

Why it matters:

- affects need for HUD/state presentation abstractions

### C. Failure Model

- no-fail
- soft fail
- hard fail

Why it matters:

- tells us whether reset/retry/state rollback primitives matter

### D. Tempo

- slow / deliberate
- medium
- fast / reactive

Why it matters:

- influences whether timing/cooldown/tick helpers matter

### E. Scene Density

- single-object focus
- small scene
- crowded scene

Why it matters:

- influences entity querying, lifecycle, and overlap/picking priorities

## 5. Authoring Complexity Bands

This classifies how much abstraction authors need.

### Band 1. Primitive-Only Ads

Can be built with:

- transforms
- events
- state
- sound
- visibility/lifecycle

Examples:

- simple tap reward
- rotate/reveal
- one-shot interaction beat

Implication:

- add missing primitives before adding high-level APIs

### Band 2. Pattern-Based Ads

Need repeated helpers but not a full template DSL.

Examples:

- collect loop
- drag-to-place
- lane swipe
- simple upgrade loop

Implication:

- good target for reusable helpers like:
  - tappable
  - draggable
  - collectible
  - lane mover
  - progress tracker

### Band 3. Template-Family Ads

Need strong defaults, opinionated flow, and limited variation.

Examples:

- merge-ad format
- runner-ad format
- 3D collection-ad format

Implication:

- good target for future high-level authoring languages

## Abstraction Levels

This is the most important design decision table.

### Level A. Core Primitive

Use when:

- concept is cross-family
- appears in both 2D and 3D
- maps to many ad families

Examples:

- state
- if
- let / set
- string/scalar/boolean expressions
- visibility
- destroy
- timers

### Level B. Family Primitive

Use when:

- concept is shared within 2D or 3D, but not cross-dimensional

Examples:

- `vec2`
- `vec3`
- 2D draw systems
- 3D model component
- 3D transform access

### Level C. Mid-Level Helper

Use when:

- concept appears across many ads
- but is really a composition of primitives
- authors benefit from not rebuilding it manually

Examples:

- tappable target
- collectible entity
- draggable item
- lane movement
- progress tracker
- upgrade step

### Level D. High-Level Playable-Ad API

Use when:

- concept is strongly tied to a family of ads
- the author should think in terms of the pattern itself

Examples:

- runner ad
- merge ad
- collection ad
- reveal/fix ad

## Current Coverage vs Gaps

## Covered Well Today

- primitive expressions
- shared state
- 2D interaction basics
- 3D transform interaction basics
- sound control
- targeted tap in 3D

## Partially Covered

- repeatable interaction loops
- lifecycle feedback
- transform-driven reward feedback
- cross-event persistent gameplay state

## Clearly Missing for Playable-Ad Authoring

- visibility / hide / show
- destroy / remove lifecycle
- timers and countdown-like primitives
- drag/drop interaction
- overlap / zone triggers
- spawn / replace / upgrade helpers
- progress / goal helpers
- CTA/end-state primitives

## Prioritization Framework

Before adding any new feature, classify it with these questions:

1. Which ad families need it?
2. Is it cross-dimensional or family-specific?
3. Is it a primitive, helper, or high-level pattern?
4. Can it be composed from existing primitives cleanly?
5. Does it improve authoring speed for multiple ad families?
6. Does it help future builder UX?

If a feature fails most of those checks, it probably should not be first-class yet.

## Recommended Next Primitive Candidates

These are the best next low-level additions after the current checkpoint.

### 1. Visibility / Enabled Lifecycle

Why:

- broadly useful
- needed for reveal, collect, transform, choice, and reward beats
- works in both 2D and 3D

Target level:

- core primitive contract

### 2. Destroy / Remove Lifecycle

Why:

- useful across many ad families
- cleaner than keeping consumed entities alive forever

Target level:

- shared statement primitive

### 3. Timer / Elapsed Helpers

Why:

- needed for timing, staged sequences, scripted funnels, and CTA logic

Target level:

- core primitive or helper

### 4. Drag / Drop Interaction

Why:

- unlocks a major family of playable ads

Target level:

- probably family primitive + helper API

### 5. Overlap / Target-Zone Rules

Why:

- needed for drag, runner, collect, place, and merge interactions

Target level:

- family primitive or helper depending on backend shape

## Recommended Next Mid-Level Helpers

After the next primitives, the strongest helper candidates are:

- collectible
- tappable target
- draggable item
- progress tracker
- goal counter
- reward reveal

These should be designed as reusable compositions, not new backend leaks.

## Recommended Next High-Level Language Direction

Once the primitive set is stronger, the first serious high-level playable-ad family candidates are:

- tap/collect ad
- drag/place ad
- reveal/transform ad
- lane runner ad

Those are broad enough to matter and specific enough to justify constrained authoring surfaces later.

## Decision Rule

Near-term language work should follow this order:

1. add missing cross-family primitives
2. add reusable helper abstractions for repeated patterns
3. only then design high-level playable-ad family APIs

This avoids prematurely hardcoding one game style into the language while still moving toward ad-focused authoring.
