# Package Graph Refactor Plan

## Goal

Restructure the workspace so the dependency graph is acyclic, exports are controlled, tree-shaking is preserved, and consumers import from scoped public entrypoints instead of internal package structure.

This refactor should make the monorepo easier to evolve toward:

- a dedicated language frontend
- a language server
- a stable public compiler API
- a clearer separation between domain contracts, domain logic, and codegen/runtime glue

## Problems With the Current Structure

The current package split is better than the original single-package layout, but it still has structural problems:

- `@7play/core` owns too many concerns
  - schema/types
  - validation
  - traversal
  - runtime helper exports
- `@7play/compiler` depends on types and validation concepts that are currently sourced from `core`
- public exports are not yet cleanly separated from internal package layout
- some package exports still expose internal source-only entrypoints
- consumers can still end up depending on internal layering decisions instead of stable API boundaries

Even when cycles are mechanically avoided, the current graph is too easy to regress because the package responsibilities are still mixed.

## Target Package Graph

Target package layout:

```txt
packages/
  types/
  core/
  compiler/
  api/
  templates/
  language/
  language-server/

apps/
  demo/
```

Target dependency graph:

```txt
@7play/types
  -> no internal runtime package dependencies

@7play/core
  -> @7play/types

@7play/compiler
  -> @7play/types
  -> @7play/core

@7play/api
  -> @7play/types
  -> @7play/compiler

@7play/templates
  -> @7play/types

@7play/language
  -> @7play/types
  -> @7play/core

@7play/language-server
  -> @7play/language
  -> @7play/core
  -> @7play/types

@7play/demo
  -> @7play/api
  -> @7play/templates
```

Allowed direction:

```txt
types -> core -> compiler -> api -> apps
               \
                -> language -> language-server
```

Disallowed direction:

- `core -> compiler`
- `types -> compiler`
- `api -> core` without going through curated exports
- `demo -> core` once `api` is in place

## Package Responsibilities

### `@7play/types`

Owns the lowest-level shared contracts.

Contents:

- domain AST / input types
- schema objects
- expression types
- binding-ref types
- component/system/event type definitions
- stable shared compile-time contracts

Should not contain:

- semantic validation logic
- normalization logic
- code generation
- esbuild/browser runtime glue

Design rules:

- keep it dependency-light
- keep it side-effect free
- keep exports stable and predictable

### `@7play/core`

Owns pure domain logic.

Contents:

- semantic validation
- normalization
- traversal helpers
- entity tree helpers
- domain analysis helpers

Should depend on:

- `@7play/types`

Should not contain:

- browser compiler entrypoints
- esbuild bundling entrypoints
- runtime virtual module glue
- consumer-facing facade exports

### `@7play/compiler`

Owns compilation and runtime-specific codegen/bundling glue.

Contents:

- `compile()`
- code generation
- browser compiler entrypoints
- esbuild bundler entrypoints
- runtime injection / virtual module usage

Should depend on:

- `@7play/types`
- `@7play/core`

Should not define:

- source-of-truth domain schemas
- semantic validation rules

### `@7play/api`

Owns the controlled public surface.

Purpose:

- give consumers stable imports
- hide internal package layout
- prevent accidental deep imports into implementation packages

Possible public entrypoints:

- `@7play/api/browser`
- `@7play/api/esbuild`
- `@7play/api/schema`
- `@7play/api/types`

Example consumer imports:

```ts
import { createBrowserCompiler } from "@7play/api/browser";
import { compileWithEsbuild } from "@7play/api/esbuild";
import { Schema } from "@7play/api/schema";
```

The public app-facing surface should eventually come from `api`, not directly from `core` or `compiler`.

### `@7play/templates`

Owns shared templates and sample content.

Should depend on:

- `@7play/types`

Should not depend on:

- `compiler`
- `demo`

### `@7play/language`

Future language frontend package.

Should own:

- Langium grammar
- lowering from language AST to domain AST
- syntax-oriented language tooling helpers

Should depend on:

- `@7play/types`
- optionally `@7play/core` for semantic integration

Should not depend on:

- `compiler`

### `@7play/language-server`

Future LSP-facing package.

Should own:

- language server integration
- semantic tooling surface
- editor/server glue

Should depend on:

- `@7play/language`
- `@7play/core`
- `@7play/types`

## Public Import Rules

### Internal package-to-package imports

Internal code should import other packages only through package names:

```ts
import { Schema } from "@7play/types/schema";
import { validateInput } from "@7play/core/validation";
import { compile } from "@7play/compiler";
```

Do not use cross-package relative source imports like:

```ts
../../../other-package/src/...
```

### Consumer-facing imports

Consumers should eventually prefer:

```ts
import { createBrowserCompiler } from "@7play/api/browser";
```

not:

```ts
import { createBrowserCompiler } from "@7play/compiler/browser";
```

The `compiler/...` form is acceptable during migration, but `api/...` is the intended long-term surface.

## Tree-Shaking Requirements

The package structure should support tree-shaking by design:

- keep `types` side-effect free
- keep `core` free of browser/esbuild entrypoints
- isolate `browser` and `esbuild` into compiler subpath entrypoints
- expose narrow public entrypoints from `api`

Desired behavior:

- browser consumers do not pull in Node/esbuild-only entrypoints
- schema-only consumers do not pull in compiler glue
- templates do not pull in codegen/runtime concerns

## TypeScript Project References

Project references should match the clean graph.

Recommended rules:

- each package is `composite`
- each package has its own `tsBuildInfoFile`
- `references` only point downward in the dependency graph

Target references:

- `core` references `types`
- `compiler` references `types` and `core`
- `api` references `types` and `compiler`
- `templates` references `types`
- `language` references `types` and optionally `core`
- `language-server` references `language`, `core`, and `types`
- `demo` references `api` and optionally `templates`

The root `tsconfig.json` should aggregate those package references only.

## Export Control Rules

Implementation packages should expose only what they intentionally support.

Examples:

### `@7play/types`

Allowed:

- `@7play/types`
- `@7play/types/schema`
- `@7play/types/expressions`

### `@7play/core`

Allowed:

- `@7play/core`
- `@7play/core/validation`
- `@7play/core/normalize`
- `@7play/core/entity-tree`

### `@7play/compiler`

Allowed:

- `@7play/compiler`
- `@7play/compiler/browser`
- `@7play/compiler/esbuild`

Avoid exposing:

- `src/...`
- arbitrary internal folders

## Migration Plan

### Phase 1 — Create `@7play/types`

Move into `types`:

- schema definitions
- expression definitions
- binding ref definitions
- domain input types

Cleanup in this phase:

- remove schema/type ownership from `core`
- make `core` and `compiler` import these only from `@7play/types`
- keep behavior unchanged

Acceptance:

- `core` no longer owns the primary domain type layer
- `compiler` no longer imports schema/types from `core`

### Phase 2 — Narrow `@7play/core`

Keep in `core` only:

- validation
- normalization
- traversal
- analysis helpers

Move out of `core`:

- browser compiler entrypoints
- esbuild entrypoints
- runtime compiler facade symbols

Cleanup in this phase:

- ensure `core` depends only on `types`
- no `core -> compiler` dependency

Acceptance:

- `core` is a pure domain-logic package
- no browser/esbuild/runtime glue remains there

### Phase 3 — Finalize `@7play/compiler`

Make `compiler` the owner of:

- `compile()`
- browser compile entrypoint
- esbuild compile entrypoint
- runtime module glue

Cleanup in this phase:

- all compile-related entrypoints come from `compiler`
- `compiler` depends only on `types` and `core`
- `compiler` has proper `dist` outputs and public subpath exports

Acceptance:

- `@7play/compiler/browser` works as the stable browser entrypoint
- `@7play/compiler/esbuild` works as the stable Node/esbuild entrypoint

### Phase 4 — Add `@7play/api`

Introduce a curated public facade.

Cleanup in this phase:

- decide which exports are public
- stop pointing consumers directly at `core`
- move demo toward `@7play/api/...`

Acceptance:

- public consumer imports are stable and intentional
- internal package layout can evolve behind the facade

### Phase 5 — Retarget Demo and Templates

Cleanup in this phase:

- demo depends on `api`, not directly on `core`
- templates depend on `types`, not compiler/runtime packages

Acceptance:

- app-facing usage follows the final consumer story

### Phase 6 — Language Packages

After the graph is stable:

- add `language`
- add `language-server`

Cleanup in this phase:

- keep them above `types` and `core`
- do not let them reach down into compiler internals

## Immediate Next Steps

Recommended next execution order:

1. Create `packages/types`
2. Move schema/type definitions there
3. Update `core` and `compiler` imports to use `@7play/types/...`
4. Keep browser/esbuild entrypoints in `compiler`
5. Add `packages/api`
6. Retarget demo to `@7play/api/browser`

## Success Criteria

The refactor is complete when:

- the package graph is acyclic
- `tsc -b` works cleanly across the workspace
- public imports are scoped and intentional
- consumers do not need deep/internal imports
- tree-shaking boundaries are clear
- `core` no longer acts as a catch-all package
