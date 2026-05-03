# Audio Template Plan

Goal: support an `Audio Playing` demo template using generic runtime/schema features, not one-off template hacks.

## Principles

- Prefer reusable language features over template-specific shortcuts.
- Keep asset references compile-time (`soundId`, `spriteId`) and runtime object access binding-based (`binding-ref`).
- Add the smallest generic slice first, then reassess the remaining blockers.

## Current Fit

These parts are already supported:

- Top-level `sounds`
- `sound-controller` with persistent controller creation
- `resume-sound`, `pause-sound`, `toggle-sound`
- Generic `set` on sound controller props
- Root `onKeyPress`
- Root `onUpdate`
- Sprite loading
- `pos`, `rotate`, `anchor`

## Blockers

### Slice 1

- `onTouchStart` event
- `onKeyPressRepeat` event
- One-shot sound play system for transient audio
  - should take `soundId`
  - should support optional `loop`, `paused`, `volume`, `speed`, `detune`

These unblock:

- Enter / touch bell playback
- Piano-style key mappings with transient `detune`
- Repeat key handlers for volume / speed adjustments

### Slice 2

- `scale` component
- `onDraw` event
- Generic draw systems such as `draw-rect`

These unblock:

- Rotating bag scale
- Audio progress bar

### Slice 3

- Richer method-call support with args
  - example: `seek(4.24)`
- Richer value/string expressions
  - conditionals
  - string interpolation / composition
  - formatting helpers like fixed precision

These unblock:

- Text guide equivalent to `updateText()`
- Method calls like `music.seek(4.24)`

### Slice 4

- Runtime expressions in component inputs
  - example: `pos(center())`

This unblocks:

- Dynamic component initialization from runtime values

## Template Notes

- The source example uses `background: "5ba675"`. In our model this should be `"#5ba675"`.
- `updateText()` should not become a named function in the current DSL. When supported, it should be modeled inline inside `onUpdate`.
- The keyboard piano loop should not introduce a template-specific iteration primitive. Until a real macro/expansion feature exists, it should be expanded into individual handlers.

## Implementation Order

1. Add `onTouchStart`
2. Add `onKeyPressRepeat`
3. Add `play-sound-once`
4. Reassess remaining gaps before moving to draw / text-expression work
