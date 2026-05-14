# 3D Engine Decision Memo

## Goal

Choose the most suitable 3D runtime substrate for `7play-3d`.

This decision is **not** about finding the “best engine” in the abstract.
It is about finding the best fit for:

- browser-first playable ads
- future single-file bundling
- direct lowering from the DSL
- preserving composability in the language
- keeping runtime/deployment friction low

## Hard Constraints

The chosen engine should be evaluated against these constraints:

- web/browser delivery is a first-class path
- the generated output can later be post-bundled into a single deliverable
- the engine does not force the DSL to become editor-specific
- the engine exposes enough runtime features to support:
  - transforms
  - input/picking
  - audio
  - animation
  - lightweight gameplay logic
- the engine should not make the compiler/backend dramatically more complex than necessary

## Soft Constraints

- ECS is helpful but not required
- batteries included are helpful, but only if they do not hurt the web/playable-ad story
- high-level engine ergonomics are useful, but the DSL itself is expected to be the main high-level authoring layer

## Shortlist

The real shortlist is:

- PlayCanvas
- Babylon.js
- Cocos Creator

These are the most credible candidates under the current constraints.

## Option 1: PlayCanvas

### Fit

PlayCanvas is the safest continuation from the current architecture.

Why:

- browser-first engine
- strong real-time web 3D support
- entity/component model is sufficient for DSL lowering
- JS-native runtime is easy to integrate with the current compiler/generator shape
- easier path to post-bundling because the output is already JS-oriented

### Strengths

- web-first by design
- strong runtime substrate for graphics, animation, physics, XR, audio, input
- predictable browser behavior
- good fit for generated JavaScript output
- no mandatory editor lock-in for engine usage

### Weaknesses

- lower-level than ideal
- more backend glue is needed to achieve `kaplay`-like ergonomics
- some features need adapters instead of direct one-liner lowering

### Impact on 7play

PlayCanvas supports the current strategy well:

- engine as substrate
- `7play` as the high-level layer

This keeps the language in control of composability rather than depending on engine ergonomics.

## Option 2: Babylon.js

### Fit

Babylon.js is the strongest alternative if we want a richer built-in engine layer without leaving the web-native JS model.

Why:

- browser-first
- large engine feature surface
- strong built-in support for scene systems, cameras, picking, audio, animation, physics integration
- still JavaScript/web-native, so bundling remains practical

### Strengths

- more batteries-included feel than PlayCanvas in several areas
- strong rendering/runtime capabilities
- good game-engine convenience layer
- likely less manual adapter work in some areas

### Weaknesses

- not obviously simpler than PlayCanvas for DSL lowering
- bigger surface area can make the backend less disciplined if we overfit to engine-specific APIs
- likely more temptation to let engine patterns leak into the DSL

### Impact on 7play

Babylon.js could reduce some backend pain, but it risks moving the language toward Babylon-shaped abstractions instead of keeping the DSL clean and portable.

It is a serious option, but switching would need clear evidence that it materially reduces backend complexity without harming DSL discipline.

## Option 3: Cocos Creator

### Fit

Cocos Creator is a serious engine, but it is the least natural fit for the current compiler direction.

Why:

- real 2D/3D engine
- web publishing is supported
- batteries-included and editor-friendly

But:

- it is more editor/platform-shaped than the current direct-codegen model
- it feels less like a clean target for generated runtime code than PlayCanvas or Babylon.js

### Strengths

- broad engine feature set
- real 3D support
- web export exists
- strong production pedigree

### Weaknesses

- more toolchain/editor-shaped
- likely more friction when generating directly from our DSL
- risk of backend coupling to Cocos-specific build/runtime structure

### Impact on 7play

Cocos Creator looks more appealing if we want to generate into an engine project workflow.

It looks less appealing if we want:

- direct runtime generation
- custom packaging control
- minimal engine/editor assumptions in the compiler

## Comparison by Actual Project Criteria

### 1. Browser-first runtime

Best:

- PlayCanvas
- Babylon.js

Still viable:

- Cocos Creator

Winner:

- PlayCanvas

Reason:

- strongest fit with browser-native generation and current architecture

### 2. Future single-file bundling

Best:

- PlayCanvas
- Babylon.js

Still viable:

- Cocos Creator

Winner:

- PlayCanvas

Reason:

- JS-native generated output and current compiler structure make post-bundling simpler

### 3. DSL lowering fit

Best:

- PlayCanvas

Strong alternative:

- Babylon.js

Weaker:

- Cocos Creator

Winner:

- PlayCanvas

Reason:

- current language/backend structure already maps well enough onto its substrate

### 4. Batteries included

Best:

- Babylon.js
- Cocos Creator

Good enough:

- PlayCanvas

Winner:

- Babylon.js

Reason:

- richest engine-level convenience without leaving the web-native JS space

### 5. Risk of backend over-coupling

Lowest risk:

- PlayCanvas

Moderate:

- Babylon.js

Highest:

- Cocos Creator

Winner:

- PlayCanvas

Reason:

- its lower-level nature makes it easier to keep the DSL in charge of abstraction

## Decision

### Recommended engine for now

**Stay with PlayCanvas.**

### Why

PlayCanvas remains the best overall fit for the current project because:

- it is the safest browser-first substrate
- it aligns with the current JS codegen architecture
- it keeps post-bundling feasible
- it lets `7play` remain the high-level composable authoring layer

Babylon.js is the most credible alternative, but not yet compelling enough to justify a switch.

Cocos Creator is a serious engine, but it is less aligned with the current compiler/runtime strategy.

## What Would Justify Reopening the Decision

We should revisit the engine choice only if one of these happens:

- PlayCanvas backend complexity keeps growing faster than language value
- Babylon.js clearly reduces backend code while preserving DSL cleanliness
- Cocos Creator becomes attractive because we deliberately move toward an engine-project generation model

## Current Recommendation

1. Stay on PlayCanvas
2. keep improving the language as the high-level authoring layer
3. keep backend cleanup disciplined so low-level engine quirks do not leak into the DSL
4. only reconsider Babylon.js if we hit repeated substrate friction in:
   - picking/input
   - audio
   - animation
   - packaging/runtime complexity

## Sources

- [PlayCanvas engine](https://playcanvas.com/products/engine)
- [PlayCanvas ECS docs](https://developer.playcanvas.com/user-manual/ecs/)
- [Babylon.js specifications](https://www.babylonjs.com/specifications/)
- [Babylon.js games page](https://www.babylonjs.com/games/)
- [Cocos Creator](https://www.cocos.com/en/creator)
- [Cocos Creator 3D docs](https://docs.cocos.com/creator/3.0/manual/en/3d/)
- [Cocos Creator web publish docs](https://docs.cocos.com/creator/2.3/manual/en/editor/publish/publish-web.html)
