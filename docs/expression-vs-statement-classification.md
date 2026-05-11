# Expression vs Statement Classification

## Purpose

This document defines which current 2D language constructs are:

- expression-only
- statement-only
- explicit DSL declarations
- ambiguous / decision-needed

It exists to support the generic refs/access/calls redesign without accidentally flattening the authored DSL surface.

## Design Rule

The language should keep:

- explicit DSL surface for:
  - entities
  - components
  - systems
  - events
  - top-level asset/config sections

The generic redesign should apply only to:

- the value/reference layer used inside those DSL forms

So the question here is not:

- “should everything become an expression?”

It is:

- “which current constructs are values, and which are effects/declarations?”

## Categories

### 1. Expression-only

These produce values and should be valid inside larger expressions.

#### Primitive values

- number literal
- string literal
- boolean literal

#### Primitive expression mechanics

- scalar arithmetic
  - `+`
  - `-`
  - `*`
  - `/`
- scalar comparisons
  - `==`
  - `!=`
  - `>`
  - `>=`
  - `<`
  - `<=`
- boolean logic
  - `!`
  - `&&`
  - `||`
- parentheses

#### String composition

- `concat [...]`
- `fixed (...) digits`
- expression `if`

#### Current value refs / access

- builtin scalar refs
  - `width`
  - `height`
  - `dt`
- local refs
  - `local foo`
- entity scalar access
  - `entity player.width`
  - `entity player.pos.x`
- entity vec2 access
  - `entity player.pos`
  - `entity player.velocity`
- controller scalar property access
  - `controller music.volume`
  - `controller music.speed`
- controller boolean property access
  - `controller music.paused`
- controller scalar calls
  - `controller music.time()`
  - `controller music.duration()`

#### 2D value constructors

- vec2 literal pair
  - current surface form is positional pair usage through `Vec2LiteralExpr`
- `vec2` call argument wrapper when used as a value carrier in call args

Note:

- vec2 stays 2D-owned
- but it is still a value expression within the 2D family

### 2. Statement-only

These perform effects and should not be treated as general expressions.

#### Assignment / control

- `set ...`
- system-level `if { ... } else { ... }`

#### Motion / transform effects

- `moveBy ...`
- `moveTo ...`
- `rotateBy ...`
- `spin ...`
- `constantVelocity ...`
- `arrowKeysMovement ...`

#### Audio runtime effects

- `playSoundOnce ...`
- `pauseSound ...`
- `resumeSound ...`
- `toggleSound ...`
- `setVolume ...`

#### Rendering / debug effects

- `drawRect ...`
- `drawText ...`
- `log ...`
- `kaboom ...`

#### Runtime calls with effect semantics

- `call ...`
- entity call target methods
  - `destroy()`
  - `nudge(...)`
- event call target methods
  - `cancel()`
- controller statement call target methods
  - `seek(...)`
  - `setLabel(...)`

These are intentionally statement-level right now, even when they look “call-like”.

### 3. Explicit DSL Declarations

These should remain explicit family-language surface and are not candidates for generic expression treatment.

#### Top-level structure

- `entity { ... }`
- `config { ... }`
- `sprites [...]`
- `sounds [...]`

#### Entity substructure

- `children [...]`
- `components [...]`
- `systems [...]`
- `events [...]`

#### Components

- `anchor ...`
- `circle ...`
- `dir ...`
- `hexColor ...`
- `opacity ...`
- `outline ...`
- `polygon ...`
- `pos ...`
- `rect ...`
- `rgbColor ...`
- `rotate ...`
- `scale ...`
- `speed ...`
- `sprite ...`
- `text ...`
- `velocity ...`

#### Event declarations

- `keyPress ...`
- `keyDown ...`
- `keyPressRepeat ...`
- `touchStart ...`
- `draw ...`
- `update ...`

#### System declarations with binding/declaration behavior

- `soundController ...`
- `let ...`

Notes:

- `let` introduces a local binding and should stay statement/declaration-like
- `soundController` introduces a controller binding and should stay declaration-like

### 4. Ambiguous / Decision-Needed

These are the cases the generic refs/access/calls redesign should examine carefully.

#### A. Generic call expressions

Question:

- should value-returning controller calls eventually become generic call expressions?

Current answer:

- yes, likely

Examples:

- `controller music.time()`
- `controller music.duration()`

These are already value-producing and are strong candidates for generic call-expression treatment.

#### B. Effectful call syntax

Question:

- should effectful operations that currently look like calls remain statement-only?

Current answer:

- yes

Examples:

- `entity player.destroy()`
- `event pulse.cancel()`
- `controller music.seek(1)`

These should likely stay statement-only even if the access/call syntax becomes more generic.

#### C. Vec2 constructor syntax

Question:

- should 2D eventually expose an explicit `vec2(...)` expression rather than relying on positional pair parsing?

Current answer:

- undecided

This is a good candidate for later cleanup, but it is orthogonal to the generic refs/access/calls redesign.

#### D. Locals and builtins

Question:

- should `local foo` and builtins like `dt`, `width`, `height` stay family-owned or become more generic reference forms later?

Current answer:

- keep family-owned for now

This should be revisited only if the 3D contract reveals a truly shared model.

## Recommended Rule for the Next Redesign

The generic refs/access/calls spike should only target the expression-capable side of the language:

- refs
- property access
- value-returning calls
- expression composition

It should explicitly exclude:

- component/system/event/entity DSL declarations
- statement-only side effects
- binding/declaration forms like `let` and `soundController`

## Immediate Consequence

The next spike should model:

- generic references
- generic property access
- generic value-returning calls
- semantic type resolution

while keeping:

- explicit DSL unions for components/systems/events/entities
- statement-only operations out of the expression model
