# Generic Refs / Access / Calls Resolver Contract

## Purpose

This document defines the semantic contract for the generic refs/access/calls redesign.

It answers:

- what the resolver layer needs to know
- what the grammar should stop knowing
- what downstream validation and codegen should consume

This is intentionally language-architecture focused, not implementation-specific.

## Design Goal

The grammar should eventually parse generic value atoms like:

- identifier refs
- property access
- value-returning calls

without encoding runtime vocabulary such as:

- `EntityAxisMember`
- `ControllerCallMember`
- `ControllerPropertyMember`

That means the semantic layer becomes the single source of truth for:

- symbol resolution
- member resolution
- call legality
- resulting type
- assignability
- statement-vs-expression legality

## Scope

This contract is for the **value/reference layer** only.

It does **not** replace the explicit DSL surface for:

- components
- systems
- events
- entities
- top-level asset/config sections

Those remain explicit family-language constructs.

It now sits under a minimal shared internal boundary:

- `Expression`
- `Statement`

The explicit DSL surface still parses into components/systems/events/entities, but the resolver contract should increasingly operate on shared expression semantics rather than grammar-specific value nodes.

## Core Concepts

### 1. Reference

A reference is the base symbol before access chaining.

Examples:

- `width`
- `dt`
- `player`
- `music`
- `local score`

### 2. Access Chain

An access chain is the sequence after the base symbol.

Examples:

- `.pos`
- `.pos.x`
- `.time()`
- `.resume()`

### 3. Result Type

A successfully resolved reference or access chain should produce a semantic result kind.

Current expected kinds:

- `scalar`
- `boolean`
- `string`
- `vec2`
- `void`
- `unknown`

Future kinds may include:

- `vec3`
- `entity`
- `controller`
- `color`
- `eventHandle`

### 4. Capability Validity

A chain may be syntactically valid but semantically invalid.

Examples:

- `player.angle` on an entity without rotate capability
- `music.volume()` when `volume` is a property
- `player.pos.z` in 2D

### 5. Context Legality

Some resolved things can appear:

- inside expressions
- only on the left-hand side of assignment
- only as statements

Examples:

- `music.time()` -> expression-capable
- `music.seek(1)` -> statement-only
- `player.pos.x` -> expression-capable
- `player.destroy()` -> statement-only

## Resolver Responsibilities

The semantic layer should eventually provide these operations.

## 1. `resolveReference(...)`

### Purpose

Resolve a base symbol before access chaining.

### Input

- current scope / document context
- parsed base reference node

### Output

A result shaped roughly like:

```ts
type ReferenceResolution =
  | {
      status: "ok";
      symbolKind: "builtin" | "local" | "entity" | "controller" | "event";
      symbolName: string;
      valueKind: "scalar" | "boolean" | "string" | "vec2" | "unknown";
      target: unknown;
    }
  | {
      status: "error";
      message: string;
    };
```

### Notes

- this resolves only the base symbol
- it should not decide access-chain legality yet
- `valueKind` may be `unknown` for receiver-like symbols such as entities/controllers

## 2. `resolveAccessChain(...)`

### Purpose

Resolve property/call chaining against a resolved base symbol.

### Input

- `ReferenceResolution`
- parsed access segment list

### Output

A result shaped roughly like:

```ts
type AccessChainResolution =
  | {
      status: "ok";
      resultKind: "scalar" | "boolean" | "string" | "vec2" | "void" | "unknown";
      assignable: boolean;
      expressionCapable: boolean;
      statementOnly: boolean;
      path: Array<{
        member: string;
        segmentKind: "property" | "call";
      }>;
    }
  | {
      status: "error";
      message: string;
    };
```

### Notes

- this is where family/runtime semantics should live
- this should validate:
  - member existence
  - property vs call legality
  - chaining legality
  - final result kind

## 3. `resolveExprType(...)`

### Purpose

Return the semantic result type of a parsed expression node.

### Input

- any expression node

### Output

Something like:

```ts
type ExprKind = "scalar" | "boolean" | "string" | "vec2" | "void" | "unknown";
```

### Notes

- this should work for:
  - literals
  - arithmetic expressions
  - boolean expressions
  - string composition
  - generic refs/access/calls
- this should be the main contract consumed by validation

## 4. `isAssignable(...)`

### Purpose

Determine whether an expression-like access target can appear on the left side of `set`.

### Input

- a resolved reference/access chain

### Output

- `true` / `false`

### Expected examples

- `local score` -> assignable
- `controller music.volume` -> assignable
- `controller music.time()` -> not assignable
- `entity player.pos.x` -> likely not assignable in current model

## 5. `isStatementOnlyCall(...)`

### Purpose

Determine whether a call-like form can only appear as a statement.

### Input

- resolved reference/access chain

### Output

- `true` / `false`

### Expected examples

- `music.time()` -> false
- `music.duration()` -> false
- `music.seek(1)` -> true
- `player.destroy()` -> true
- `pulse.cancel()` -> true

## 6. `isExpressionCapable(...)`

### Purpose

Explicitly model whether a resolved access/call may appear as an expression atom.

### Input

- resolved reference/access chain

### Output

- `true` / `false`

### Notes

- this is distinct from `resultKind`
- something can resolve successfully but still be statement-only

## Family Ownership

The contract should be layered like this:

### Core responsibilities

- define the resolver interfaces/types
- define primitive expression typing rules
  - arithmetic -> scalar
  - comparisons -> boolean
  - boolean logic -> boolean
  - string composition -> string

### 2D responsibilities

- implement symbol categories for current 2D surface:
  - builtins
  - locals
  - entities
  - controllers
  - events if needed
- implement access legality:
  - entity property/capability rules
  - controller property/call rules
  - vec2 axis rules
- implement statement-only call classification

### 3D responsibilities later

- implement its own symbol/access legality on the same contract
- avoid changing the core resolver interface

## Validation Consumers

The following validation decisions should eventually consume the resolver contract instead of grammar unions:

- whether an expression is scalar/boolean/string/vec2 in context
- whether a member exists
- whether a call is legal
- whether an access is assignable
- whether a statement-only call is incorrectly used as an expression

## Codegen Consumers

Codegen should eventually consume resolved meaning, not grammar-specialized node names.

Examples:

- emit builtin scalar access
- emit controller property vs call
- emit entity property chains
- reject semantically invalid chains before JS generation

## Migration Guidance

Recommended production migration order:

1. implement this contract alongside the current model
2. adapt one narrow path first
   - controller value access/calls
3. adapt entity value access next
4. only after that collapse more specialized access expr families

## Non-Goals

This contract does not require:

- flattening the DSL surface into generic syntax
- making effectful DSL commands into expressions
- moving vec2 out of `7play-2d`
- implementing `7play-3d` immediately

## Success Criteria

This contract is successful when:

1. generic refs/access/calls can be parsed without grammar-owned runtime vocab unions
2. validation can rely on semantic resolution instead of rule names
3. codegen can lower from resolved meaning instead of AST special cases
4. 2D and future 3D can implement different runtime semantics behind the same contract
