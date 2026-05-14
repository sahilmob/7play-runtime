# 3D Engine Decision Memo

## Decision

`7play-3d` should move forward with **Three.js + bitECS** as the mainline 3D backend.

The existing **PlayCanvas** backend stays in the repo as a secondary implementation and reference path, but it is no longer the primary target for `.sp3`.

## Why

The DSL is now cleanly separated from generation, so the engine choice should optimize for:

- time to value
- backend clarity
- mobile playable-ad fit
- long-term composability
- keeping the runtime self-owned where it matters

After comparing the same representative `.sp3` slice across:

- PlayCanvas
- IWSDK
- Three.js + bitECS

the result was:

- **IWSDK** produced the thinnest generated output
- **Three.js + bitECS** produced the best balance of explicit runtime ownership and clean lowering
- **PlayCanvas** remained the heaviest backend for the tested slice

## Why Not IWSDK

IWSDK is credible and the spike was useful, but it is still shaped around an XR-oriented world model.

That creates long-term risk for our actual target:

- mobile playable ads
- not XR
- not desktop-first immersive scenes

The main concern is not that IWSDK cannot work.
It is that it may slowly pull the runtime architecture toward:

- XR-oriented lifecycle assumptions
- XR-oriented interaction patterns
- framework-owned world structure

That is good time to value in the short term, but less aligned with the long-term runtime we actually want to own.

## Why Three.js + bitECS

Three.js + bitECS gives us:

- a browser-native 3D runtime
- direct access to the broader Three.js ecosystem
- an explicit state/system/query model
- no XR-shaped framework worldview
- cleaner alignment with the language goal that high-level APIs should lower into composable low-level primitives

It is not the smallest runtime path, but it is the cleanest self-owned one.

## Practical Tradeoff

### Short term

IWSDK would likely be slightly faster for first integration velocity.

### Long term

Three.js + bitECS is the better fit for:

- mobile-playable-ad constraints
- selective ecosystem use
- event/runtime ownership
- composable helper design
- avoiding framework-shaped language drift

So the decision is to accept a little more backend assembly now in exchange for a substrate that better matches the actual product target.

## Ecosystem Direction

The target stack should stay small and vanilla-friendly:

- `three`
- `bitECS`
- `GLTFLoader`
- `Audio` / `AudioLoader`
- `AnimationMixer`
- `three-mesh-bvh`
- `troika-three-text`

Add heavier libraries only when a real language primitive or template proves the need.

Examples:

- `Rapier` only when simple overlap helpers are no longer enough
- gesture helpers only when raw pointer handling becomes a repeated pain point

## Backend Policy

Mainline policy from here:

- `.sp2` -> KAPLAY
- `.sp3` -> Three.js + bitECS

Secondary policy:

- PlayCanvas remains implemented
- PlayCanvas can still be used as a comparison or fallback backend
- new 3D language work should not be designed around PlayCanvas-specific assumptions

## Immediate Follow-through

The repo should reflect this decision by:

1. removing spike-only backend naming and files
2. making the Three.js + bitECS backend the default `.sp3` path in demo/compiler flows
3. updating 3D planning docs so they describe Three.js + bitECS as the primary target
4. keeping PlayCanvas as a retained secondary backend, not the planning center of gravity

## References

- [Three.js docs](https://threejs.org/docs/)
- [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
- [Audio](https://threejs.org/docs/pages/Audio.html)
- [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html)
- [bitECS docs](https://bitecs.dev/docs/introduction)
- [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh)
- [troika-three-text](https://protectwise.github.io/troika/troika-three-text/)
