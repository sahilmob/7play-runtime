# Primitive Core Spike

This directory contains a disconnected grammar spike for the primitive-core redesign.

It is intentionally **not** referenced by:

- `packages/language/langium-config.json`
- parser defaults
- validation
- code generation
- CLI / extension / demo wiring

Its purpose is to make the proposed layering concrete without risking regressions in the current `.sp2` language.

## Files

- `primitive-core-spike.langium`
  - sketches a world-model-free primitive core
- `primitive-2d-spike.langium`
  - sketches a 2D layer that reuses the core mechanics and adds atoms above them
- `primitive-core-refs-spike.langium`
  - sketches generic refs/access/calls as primitive expression atoms
- `primitive-2d-refs-spike.langium`
  - keeps components/systems/events explicit while consuming that generic value layer
- `primitive-2d-ambiguity-spike.langium`
  - focuses specifically on the generic-entity-ref vs vec2-literal ambiguity that blocked the production migration
- `primitive-2d-receiver-spike.langium`
  - focuses specifically on collapsing entity/controller/event-flavored receiver heads into one generic reference model while preserving explicit DSL declarations
- `primitive-core-statements-spike.langium`
  - focuses specifically on a minimal shared statement boundary in core
- `primitive-2d-statements-spike.langium`
  - focuses specifically on the statement-block hook pattern, where core owns the `IfStatement` type while 2D still supplies the concrete nested statement union
- `primitive-core-call-spike.langium`
  - focuses specifically on a minimal shared call-statement contract in core
- `primitive-2d-call-spike.langium`
  - focuses specifically on the call-arg hook pattern, where core owns the `CallStatement` type while 2D still supplies concrete target syntax and vec2-capable call arguments

## What This Spike Is Trying to Prove

1. core can own primitive scalar / boolean / string mechanics
2. 2D can reuse those mechanics without redefining the mechanics themselves
3. 2D can own runtime-backed atoms such as builtins and entity/controller access
4. the shape is plausible in Langium without relying on rule override
5. explicit DSL surface can remain in the family language while refs/access/calls become generic atoms

## What This Spike Does Not Try to Solve Yet

- the exact final AST names
- vec2 reuse
- local-vs-core ownership
- builtin-vs-core ownership
- validator/codegen migration
- production grammar migration sequencing

This is a design artifact first, not a production grammar.

## Validation

This spike is intentionally isolated, but it should still be mechanically valid.

To regenerate it in isolation:

```bash
pnpm --filter @7play/language exec langium generate -f experimental/primitive-core-spike/langium-config.json
```

Current status:

- generation succeeds
- the only warnings are expected unreferenced access-segment rules in the primitive core spike
- those rules are kept on purpose because they model a possible future home for generic access-path shape, even though the first spike does not exercise them yet

## First Important Result

The spike now demonstrates a useful boundary:

- primitive scalar and boolean mechanics can live in core
- 2D can layer runtime-backed atoms on top
- string helpers such as `concat`, `fixed`, and expression `if` are much easier to keep in the family layer unless core also owns a more generic value system

That does not mean string helpers can never move to core.
It means that with the current layering strategy, they naturally want to reference family-owned `ScalarExpr` and `BooleanExpr`, so they are a later move rather than a first move.

## Second Important Result

The explicit-return variant demonstrates the likely production migration pattern:

- imported core rule names cannot be reused in the family grammar
- imported core declared types can still be reused
- the family grammar needs its own rule names that return shared core types

In practice, that means a production migration will likely look like:

- core declares `AddScalarExpr`, `MulScalarExpr`, `OrBooleanExpr`, etc.
- 2D introduces family-specific rule names such as `AddScalarExpr2D` or `OrBooleanExpr2D`
- those 2D rules return the shared core types instead of creating new inferred ones

That is the first spike result that directly explains how production can get off `infer` without breaking Langium's imported-rule constraints.

## Third Important Result

The generic-core variant answers the stronger question directly:

- yes, scalar add/mul implementation can live fully in core
- but only if scalar atoms are already generic enough in core
- in that model, 2D does not extend scalar parsing at all
- 2D only supplies semantics for generic references and access chains

Illustrative authored shape:

```txt
player.pos.x + width * music.speed
```

In that version:

- core owns scalar parsing completely
- 2D no longer introduces `BuiltinScalarRefExpr`, `EntityScalarAccessExpr`, or `ControllerAccessExpr` as scalar grammar atoms
- instead, 2D interprets generic core references semantically

So there are now two viable paths:

1. incremental path
   - keep 2D atoms
   - move off `infer`
   - share node ownership gradually
2. full-core path
   - redesign scalar atoms around generic references/access in core
   - move scalar parsing fully into core

The second path is cleaner architecturally, but it is also the larger semantic redesign.

## Fourth Important Result

The refs/access/calls variant demonstrates the intended hybrid architecture more directly:

- components, systems, events, and top-level entity structure remain explicit DSL surface
- the value layer inside those DSL forms becomes generic:
  - identifier refs
  - property access
  - value-returning calls

Illustrative authored shape:

```txt
text if music.paused "Paused" "Playing"
moveBy player.velocity
call pulse.cancel()
```

In that version:

- `text`, `moveBy`, and `call` still belong to explicit family-language unions
- `music.paused`, `player.velocity`, and `pulse.cancel()` are all parsed through one generic ref/access/call model
- semantic resolution, not grammar unions, decides:
  - what exists
  - what type it returns
  - whether a call is value-producing or statement-only

This is the closest spike so far to the intended long-term direction:

- explicit DSL surface in family languages
- generic expression atoms underneath
- semantic resolution as the single source of truth for meaning

## Fifth Important Result

The ambiguity-focused variant makes the current blocker concrete:

- generic entity refs and property chains work cleanly under the refs/access/calls model
- but they do **not** coexist safely with the current adjacency-based vec2 literal surface
- the viable shape is an explicit vec2 constructor, for example:

```txt
pos vec2(1, 2)
drawRect root.pos root.width root.height
moveBy root.velocity
rotateBy root.pos.x
```

That matters because the production failure was not abstract. It came from real authored shapes like:

```txt
drawRect root.pos root.width root.height
```

Once entity refs become generic, the first token sequence can be misread as:

- a scalar ref (`root.pos`)
- followed by more scalar tokens (`root.width`)

instead of:

- one vec2 value (`root.pos`)
- plus two scalar values (`root.width`, `root.height`)

The ambiguity spike demonstrates that a constructor form such as `vec2(...)` removes that conflict while preserving generic entity refs.

So the current best-known path is:

1. keep generic refs/access/calls
2. keep semantic resolution as the source of truth
3. change the vec2 literal surface if entity refs also become generic in production

## Sixth Important Result

The receiver-focused variant makes the next architectural step concrete:

- explicit DSL declarations can stay:
  - components
  - systems
  - events
  - children
- while receiver heads become fully generic:
  - `root`
  - `music`
  - `pulse`
  - `player`

Illustrative authored shape:

```txt
drawRect root.pos root.width root.height
moveBy player.velocity
rotateBy root.pos.x
set music.volume (music.volume + 0.1)
call pulse.cancel()
call root.destroy()
```

In that model:

- the grammar no longer needs dedicated receiver nodes like:
  - `EntityAccessExpr`
  - `ControllerRefExpr`
- receiver category becomes semantic, not grammatical
- the only explicit DSL distinction left is whether a construct is:
  - a component
  - a system
  - an event
  - a declaration

So the remaining grammar-level specialization should be surface DSL structure, not receiver identity.

## Seventh Important Result

The statement-focused variant clarifies the real `if` boundary:

- core can own:
  - `Statement`
  - `LetStatement`
  - `SetStatement`
  - `IfStatement` as a shared type
- 2D can still supply the nested statement union used inside branches

Illustrative authored shape:

```txt
entity {
  systems [
    if width > 100 {
      rotateBy speed;
      moveBy vec2(1, 2);
      drawRect vec2(0, 0) 20 16;
    } else {
      set speed 1;
    };
  ];
};
```

The important result is not that core owns the concrete `if` parser rule directly.
It is that a family grammar can return the shared core `IfStatement` type while recursing through the family-owned statement union.

So the current best-known pattern for `if` is:

1. core owns the shared statement model and `IfStatement` type
2. the family grammar owns the concrete recursive statement union
3. the family grammar provides the concrete `if` parser rule that returns the shared core type

This confirms that the safe production direction is:

- shared statement containers and shared `IfSystem` type in core
- family-owned recursive parser rule for now
- only later, if Langium-friendly hook mechanics become cleaner, revisit whether the concrete syntax itself can move further upward

## Eighth Important Result

The call-focused variant clarifies the real `call` boundary:

- core can own:
  - `Statement`
  - `CallStatement`
  - `CallTarget`
  - `CallArg` as a shared expression-capable contract
- 2D can still supply:
  - the concrete call-target syntax (`entity`, `event`, `controller`)
  - the concrete call-arg union
  - 2D-only expression kinds such as `Vec2Expr`

Illustrative authored shape:

```txt
entity {
  systems [
    entity root.nudge(vec2(1, 2));
    controller music.seek(speed);
    controller music.setLabel("intro");
    event pulse.cancel();
  ];
};
```

The important result is the same pattern as `if`:

- the family grammar provides the concrete parser rule
- the rule returns the shared core `CallStatement` type
- the family grammar also provides the concrete `CallArg` union and `CallTarget` surface

So the current best-known pattern for `call` is:

1. core owns the shared call statement contract
2. the family grammar owns concrete target syntax and argument kinds
3. the family grammar provides the concrete `CallSystem` parser rule that returns the shared core type
