# PlayCanvas Sound Refactor Plan

## Goal

Reduce the amount of manual sound runtime code emitted by the PlayCanvas backend while preserving the current DSL sound surface:

- `soundController music bgm ...`
- `playSoundOnce bgm ...`
- `music.paused`
- `music.volume`
- `music.speed`
- `music.time()`
- `music.duration()`
- `music.seek(...)`
- shared master-volume behavior

The target is not “remove all helpers.” The target is:

- use PlayCanvas native sound support where it is the natural fit
- keep only the thin adapter layer needed by the DSL
- make the backend feel closer to Kaplay structurally

## Current Problem

Today the PlayCanvas backend uses a large helper in:

- [packages/language/src/generation/backends/playcanvas/bootstrap.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language/src/generation/backends/playcanvas/bootstrap.ts)

The current sound path:

- stores sound urls in `__soundAssets`
- creates `Audio` objects directly
- wraps them in a controller object
- manually implements:
  - pause/resume
  - volume
  - speed
  - detune
  - time/duration
  - seek
  - controller registry
  - master-volume fanout

That works, but it means the backend is doing more browser-audio work than PlayCanvas-specific work.

## Key Distinction

There are two different needs mixed together right now:

### 1. Native engine responsibilities

These should ideally be handled by PlayCanvas itself:

- asset loading
- sound instance creation
- playback
- pause/resume
- looping
- per-instance volume
- per-instance pitch / playback rate where supported

### 2. DSL adapter responsibilities

These are still legitimate backend glue:

- exposing a controller-shaped API
- keeping the DSL surface consistent with 2D/Kaplay
- mapping DSL properties/methods onto engine-native behavior
- optional master-volume coordination across active controllers

The refactor should move more of `1` into PlayCanvas-native behavior and shrink `2` to the minimum necessary adapter.

## Design Rule

The PlayCanvas backend should not emulate an audio engine in bootstrap code.

It should:

- use PlayCanvas as the underlying sound runtime
- adapt the DSL onto that runtime
- only keep helpers for cross-cutting DSL semantics that PlayCanvas does not already model directly

## Recommended Target Shape

### Asset layer

Keep a simple generated sound asset registration step, but make it PlayCanvas-owned rather than raw-url-only:

- generate actual PlayCanvas sound assets
- let the app asset system load and own them

Possible target shape:

- `__soundAssets["bgm"] = await __loadSoundAsset(app, "bgm", "./bgm.mp3")`

instead of:

- `__soundAssets["bgm"] = "./bgm.mp3"`

## Controller layer

Keep a small controller adapter, but thin it down so it wraps a native PlayCanvas sound instance rather than a raw `Audio`.

The controller should only expose DSL needs:

- `paused`
- `volume`
- `speed`
- `time()`
- `duration()`
- `seek(...)`
- `setLabel(...)`

But the underlying play/pause/loop/volume logic should delegate to PlayCanvas native sound behavior where possible.

## Bootstrap ownership

The current `generateSoundRuntimeHelpers()` should be split conceptually into:

### A. native-loading helper

Only if PlayCanvas still needs a tiny promise wrapper around asset loading.

### B. thin controller adapter

Only for DSL-to-engine adaptation.

### C. optional shared registry

Only if master-volume fanout or controller lifecycle still needs it.

The goal is to avoid one large “manual audio runtime” helper block.

## What Should Stay Manual

These are acceptable manual helpers if PlayCanvas does not offer a direct clean equivalent:

- shared master-volume propagation across live controller instances
- DSL label/persistence metadata
- unified `time()` / `duration()` / `seek(...)` controller surface

These are adapter concerns, not signs of backend failure.

## What Should Move Toward Native PlayCanvas

These should be reviewed first for native replacement:

- sound asset loading
- sound playback creation
- loop handling
- paused/play state transitions
- per-instance volume
- speed / playback-rate handling

If PlayCanvas natively supports them cleanly, the bootstrap should stop reimplementing them with raw `Audio`.

## Phased Refactor

### Phase 1: Sound capability audit

Document which current DSL sound features map directly to PlayCanvas native sound support:

- `loop`
- `paused`
- `volume`
- `speed`
- `detune`
- `time()`
- `duration()`
- `seek(...)`

For each:

- `native`
- `native with thin adapter`
- `manual fallback still required`

This phase is about correctness before code movement.

### Phase 2: Native asset loading

Replace raw string storage in:

- [packages/language/src/generation/backends/playcanvas/sounds.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language/src/generation/backends/playcanvas/sounds.ts)

with PlayCanvas-native sound asset loading.

Success criteria:

- generated code no longer treats the sound registry as only url strings
- asset lifecycle belongs to PlayCanvas

### Phase 3: Thin controller wrapper

Replace raw `Audio` construction in `generateSoundRuntimeHelpers()` with a thin wrapper over native PlayCanvas playback instances.

Success criteria:

- helper becomes noticeably smaller
- playback state is engine-owned
- controller API remains unchanged at the DSL surface

### Phase 4: Trim or remove global registry usage

Re-evaluate whether we still need:

- `__soundControllers`
- `__masterVolume`
- `__applySoundConfig`

If master-volume fanout remains useful, keep only that part.

If not, remove it.

### Phase 5: Template validation

Prove the refactor against real templates:

- 3D tap/collect
- 3D reveal/timer
- any 2D sound-driven template that shares the DSL surface

The proof should show:

- no DSL regression
- smaller/more native 3D sound bootstrap
- preserved behavior in demo/compiler tests

## Non-Goals

This refactor should not:

- change the authored sound DSL yet
- add new sound features
- force 3D sound syntax to diverge from 2D
- introduce a new higher-level sound abstraction

This is a backend cleanup and capability-alignment pass, not a language redesign.

## Acceptance Criteria

The refactor is successful when:

- PlayCanvas sound generation relies more on native engine behavior than raw `Audio`
- the bootstrap sound helper is materially smaller and more focused
- the DSL sound surface stays the same
- tests and demo behavior remain green

## Recommended Next Action

Start with **Phase 1: Sound capability audit** before changing code.

That audit should explicitly answer:

- which current helper responsibilities are truly unavoidable adapter logic
- which are only temporary because we have not yet used native PlayCanvas sound support

## Phase 1 Audit

This audit is based on current official PlayCanvas docs and API references:

- [SoundComponent](https://api.playcanvas.com/engine/classes/SoundComponent.html)
- [SoundSlot](https://api.playcanvas.com/engine/classes/SoundSlot.html)
- [SoundInstance](https://api.playcanvas.com/engine/classes/SoundInstance.html)
- [SoundComponentSystem](https://api.playcanvas.com/engine/classes/SoundComponentSystem.html)
- [Sound component manual](https://developer.playcanvas.com/user-manual/editor/scenes/components/sound/)

### Summary

PlayCanvas already supports most of the sound features our DSL needs natively.

The current helper in:

- [packages/language/src/generation/backends/playcanvas/bootstrap.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language/src/generation/backends/playcanvas/bootstrap.ts)

is therefore doing more manual work than it should.

The biggest current mismatch is not capability. It is shape:

- our DSL wants a controller-like object
- PlayCanvas naturally gives us a `SoundComponent`, `SoundSlot`, and `SoundInstance`

So the likely correct target is:

- **native PlayCanvas sound underneath**
- **thin controller adapter on top**

not:

- raw `Audio` implementation in bootstrap

### Capability Table

#### `loop`

Status:

- native

Evidence:

- `SoundSlot.loop` exists
- `SoundInstance.loop` exists
- `SoundComponent.addSlot(...)` accepts `loop`

Conclusion:

- should move to native PlayCanvas sound

#### `paused`

Status:

- native with thin adapter

Evidence:

- `SoundSlot.pause()`
- `SoundSlot.resume()`
- `SoundSlot.isPaused`
- `SoundComponent.pause()`
- `SoundComponent.resume()`

Conclusion:

- the DSL property `controller.paused` can be a thin getter/setter adapter over native pause/resume behavior

#### `volume`

Status:

- native

Evidence:

- `SoundComponent.volume`
- `SoundSlot.volume`
- `SoundInstance.volume`
- `SoundComponentSystem.volume` for global sound-system volume

Conclusion:

- we should stop manually multiplying and fanning volume through raw `Audio` if PlayCanvas already gives us engine-level volume controls

#### `speed`

Status:

- native with mapping

Evidence:

- PlayCanvas exposes `pitch` on `SoundComponent`, `SoundSlot`, and `SoundInstance`

Conclusion:

- our DSL `speed` likely maps onto PlayCanvas `pitch`
- if we want to preserve the DSL name `speed`, that is a thin semantic mapping, not a reason to keep raw `Audio`

#### `detune`

Status:

- manual mapping still needed

Evidence:

- PlayCanvas docs surfaced `pitch`, not `detune` as a first-class field

Conclusion:

- this should be implemented as an adapter mapping:
  - `detune -> pitch multiplier`
- but this does not justify a full raw-`Audio` runtime

#### `time()`

Status:

- native with thin adapter

Evidence:

- `SoundInstance.currentTime`

Conclusion:

- this should come from the active native `SoundInstance`, not a raw `Audio` object

#### `duration()`

Status:

- native with thin adapter

Evidence:

- `SoundSlot.duration`
- `SoundInstance.duration`

Conclusion:

- use native duration information

#### `seek(seconds)`

Status:

- native with thin adapter

Evidence:

- `SoundInstance.currentTime` has both getter and setter

Conclusion:

- native support exists through the playing instance

#### master volume

Status:

- native

Evidence:

- `SoundComponentSystem.volume` controls volume for the entire sound system

Conclusion:

- the current custom `__masterVolume` bookkeeping is likely unnecessary or should become a very thin wrapper over the PlayCanvas sound system volume

#### one-shot playback

Status:

- native

Evidence:

- `SoundSlot.play()` returns a `SoundInstance`
- `SoundComponent.play(...)` is part of the component API

Conclusion:

- `playSoundOnce` should be able to lower through native slot/instance playback

### What Looks Like Pure Implementation Debt

These parts of the current helper are the strongest candidates for removal or replacement:

- raw `Audio` construction
- storing plain URL strings in `__soundAssets`
- custom pause/resume implementation on raw audio
- custom duration/currentTime handling via raw audio
- custom master-volume fanout if PlayCanvas system volume is enough

### What Still Looks Legitimate

These still look like real DSL adapter concerns:

- exposing a controller object with the DSL’s property names
- mapping `speed` to native `pitch`
- mapping `detune` onto pitch math if we keep `detune` in the DSL
- deciding which current `SoundInstance` the controller talks to
- preserving `setLabel(...)` / persistence metadata if those stay in the DSL

### Audit Decision

The next refactor should **not** start by redesigning the DSL sound model.

It should start by:

1. loading sounds as PlayCanvas sound assets
2. creating/playing native PlayCanvas slots or instances
3. replacing raw `Audio` with a thin controller adapter over those native objects

That means most of `generateSoundRuntimeHelpers()` should shrink, not just move around.
