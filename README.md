# 7play Runtime Workspace

This repository is a `pnpm` monorepo for the 7play runtime, compiler, templates, and future language tooling.

## Workspace Layout

Apps:

- [apps/demo](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/apps/demo)

Packages:

- [packages/types](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/types)
  Domain schema and shared type contracts.
- [packages/core](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/core)
  Validation, normalization, and entity-tree traversal.
- [packages/kaplay-runtime](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime)
  Embedded KAPLAY runtime source and virtual-module esbuild plugin.
- [packages/compiler](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/compiler)
  Compiler facade and backend bundling.
- [packages/api](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/api)
  Public facade package with scoped entrypoints.
- [packages/ts-frontend](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/ts-frontend)
  TypeScript-native 7play language front end and `threejs` generation path.
- [packages/templates](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/templates)
  Shared playable-ad templates.
- [packages/language-service](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-service)
  Tooling adapter layer over the TS frontend.
- [packages/language-extension](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-extension)
  Thin VS Code extension wiring.

The intended dependency direction is:

`@7play/types -> @7play/core -> @7play/compiler -> @7play/api -> apps/demo`

with `@7play/kaplay-runtime` consumed by `@7play/compiler` for browser/runtime bundling.

## Common Commands

Install dependencies:

```bash
pnpm install
```

Build the main packages:

```bash
pnpm build
```

Run workspace typecheck:

```bash
pnpm typecheck:workspace
```

Run tests:

```bash
pnpm test
```

Run the demo app:

```bash
pnpm demo:dev
```

Build the demo app:

```bash
pnpm demo:build
```

Run lint and format checks:

```bash
pnpm check:style
```

Auto-fix lint and formatting issues:

```bash
pnpm fix
```

## Public Package Entry Points

Consumer-facing imports should stay scoped to package entrypoints, for example:

```ts
import { createBrowserCompiler } from "@7play/api/browser";
import { compileWithEsbuild } from "@7play/api/esbuild";
import { Schema } from "@7play/api/schema";
```

Internal packages should avoid deep imports into other packages unless the subpath is explicitly exported and intended.

## Embedded KAPLAY Runtime

The embedded KAPLAY source and virtual-module esbuild integration live in:

- [packages/kaplay-runtime/src/generated/kaplay-source.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime/src/generated/kaplay-source.ts)
- [packages/kaplay-runtime/src/kaplay/virtual-kaplay-plugin.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime/src/kaplay/virtual-kaplay-plugin.ts)

The source blob is generated from the installed `kaplay` package.

Regenerate it manually:

```bash
pnpm generate:kaplay-source
```

Or directly through the package:

```bash
pnpm --filter @7play/kaplay-runtime sync:source
```

`@7play/kaplay-runtime` also supports:

```bash
pnpm --filter @7play/kaplay-runtime build
pnpm --filter @7play/kaplay-runtime dev
pnpm --filter @7play/kaplay-runtime dev:sync
```

- `build` regenerates the embedded KAPLAY source before building.
- `dev` watches the package TypeScript source.
- `dev:sync` watches the generator script workflow for KAPLAY source regeneration.

## Tooling

Linting and formatting use:

- `oxlint`
- `oxfmt`
- `lint-staged`
- `simple-git-hooks`

Pre-commit runs on staged files automatically through:

```bash
pnpm lint-staged
```

The repository also uses:

- `turbo` for workspace task orchestration
- TypeScript project references for cross-package typechecking

## Notes

- The demo build currently emits a Vite large-chunk warning because of the embedded browser compiler and `esbuild-wasm`. The build still succeeds.
- Generated files and build caches are ignored by lint/format checks where appropriate.
