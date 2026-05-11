# Primitive Core Scalar Spike

## Purpose

This is a disconnected design spike for the primitive-core refactor.

It is intentionally **not** wired into:

- the live `seven-play-core.langium`
- the live `seven-play-2d.langium`
- parser defaults
- validation
- code generation
- CLI / extension / demo

Its only purpose is to prove the grammar layering shape.

## What This Spike Tries to Prove

We want to know whether this structure is viable:

1. core owns primitive expression mechanics
2. 2D reuses those mechanics
3. 2D adds atoms without redefining the mechanics themselves

If this shape is viable, we can later migrate the production grammar in small steps.

## Scope

Included:

- number literals
- string literals
- boolean literals
- scalar arithmetic precedence
- boolean operator precedence
- parentheses

Excluded:

- `Vec2Expr`
- builtins like `width`, `height`, `dt`
- locals
- entity access
- controller access
- string helpers like `concat`, `fixed`, expression `if`
- systems, events, and components

## Core Sketch

The core idea is that the primitive layer owns the recursive mechanics and exposes a reusable primitive-primary hook.

Illustrative shape:

```langium
interface ScalarExpr {}
interface BooleanExpr {}
interface StringExpr {}

NumberLiteralExpr returns ScalarExpr:
    value=NUMBER;

StringLiteralExpr returns StringExpr:
    value=STRING;

BooleanLiteralExpr returns BooleanExpr:
    value=('true' | 'false');

CoreScalarExpr returns ScalarExpr:
    CoreScalarAddExpr;

CoreScalarAddExpr returns ScalarExpr:
    CoreScalarMulExpr
    ({infer AddScalarExpr.left=current} '+' right=CoreScalarMulExpr
    | {infer SubScalarExpr.left=current} '-' right=CoreScalarMulExpr)*;

CoreScalarMulExpr returns ScalarExpr:
    CoreScalarPrimaryExpr
    ({infer MulScalarExpr.left=current} '*' right=CoreScalarPrimaryExpr
    | {infer DivScalarExpr.left=current} '/' right=CoreScalarPrimaryExpr)*;

CoreScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    '(' CoreScalarExpr ')';
```

The same idea applies to booleans:

```langium
CoreBooleanExpr returns BooleanExpr:
    CoreBooleanOrExpr;

CoreBooleanOrExpr returns BooleanExpr:
    CoreBooleanAndExpr
    ({infer OrBooleanExpr.left=current} '||' right=CoreBooleanAndExpr)*;

CoreBooleanAndExpr returns BooleanExpr:
    CoreBooleanUnaryExpr
    ({infer AndBooleanExpr.left=current} '&&' right=CoreBooleanUnaryExpr)*;

CoreBooleanUnaryExpr returns BooleanExpr:
    {infer NotBooleanExpr} '!' operand=CoreBooleanUnaryExpr |
    CoreBooleanPrimaryExpr;

CoreBooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    '(' CoreBooleanExpr ')';
```

## 2D Reuse Sketch

The 2D layer should reuse the core mechanics and only extend the atom layer.

Illustrative direction:

```langium
ScalarAtom2D returns ScalarExpr:
    CoreScalarPrimaryExpr |
    BuiltinScalarRefExpr |
    LocalScalarRefExpr |
    EntityScalarAccessExpr |
    ControllerAccessExpr;

ScalarExpr returns ScalarExpr:
    ScalarAddExpr;

ScalarAddExpr returns ScalarExpr:
    ScalarMulExpr
    ({infer AddScalarExpr.left=current} '+' right=ScalarMulExpr
    | {infer SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

ScalarMulExpr returns ScalarExpr:
    ScalarPrimaryExpr2D
    ({infer MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr2D
    | {infer DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr2D)*;

ScalarPrimaryExpr2D returns ScalarExpr:
    ScalarAtom2D |
    '(' ScalarExpr ')';
```

This still duplicates thin wrapper rules in 2D, but the mechanics stay structurally aligned with core instead of being invented independently.

## Important Observation

This spike does **not** yet solve:

- generic access/call as true primitive expressions
- fully shared comparison rules across family-specific scalar atoms
- the best final home for locals and builtins

That is acceptable. The first spike only needs to prove the layering boundary.

## Questions the Spike Must Answer

1. Can core define primitive mechanics without importing 2D semantics back in?
2. Can 2D reuse those mechanics while only swapping the atom layer?
3. Does Langium stay unambiguous with this shape?
4. Is the resulting AST workable enough for a later production migration?

## Success Criteria

The spike is successful if:

- the primitive/core side is obviously world-model-free
- the 2D side clearly owns all runtime-backed atoms
- the structure is understandable enough to migrate incrementally
- we do not need illegal override-style grammar tricks

## Not a Commit Trigger by Itself

This spike document is planning and design only.

The next real implementation step should be:

1. create a disconnected experimental grammar artifact
2. validate a few primitive expressions against it
3. only then start moving production rules
