# 7play Runtime Workspace

This repository is the 7play monorepo for:

- the TypeScript-native 7play frontend compiler
- runtime backends
- the public compiler API
- the Monaco / VS Code language-service layer
- demo templates and the local demo app

The old Langium compiler path has been removed. The active language/compiler stack is:

- `@7play/ts-frontend`
- `@7play/language-service`
- `@7play/compiler`

## Workspace Layout

Apps:

- [apps/demo](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/apps/demo)
  Local playground for the browser compiler, Monaco integration, templates, and runtime preview.

Packages:

- [packages/ts-frontend](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/ts-frontend)
  TypeScript-native 7play language frontend:
  parsing, analysis, validation, lowering, and `threejs` generation.
- [packages/language-service](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-service)
  Tooling adapter layer over `ts-frontend` for diagnostics, completions, and hover.
- [packages/language-extension](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-extension)
  Thin VS Code extension wiring.
- [packages/compiler](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/compiler)
  Public compiler entrypoints for Node, browser, and esbuild integration.
- [packages/api](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/api)
  Public facade over the compiler package.
- [packages/three-runtime](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/three-runtime)
  Three.js + bitECS runtime and browser virtual-module tooling.
- [packages/kaplay-runtime](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime)
  Embedded KAPLAY runtime source and virtual-module tooling.
- [packages/templates](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/templates)
  Shared demo templates in the new TS DSL.

High-level dependency direction:

`ts-frontend -> language-service -> compiler -> api -> demo`

with runtime packages consumed by `compiler`.

## Tooling Model

The workspace uses:

- `pnpm` for workspaces and package management
- `turbo` for task orchestration, dependency-aware execution, and caching
- TypeScript project references where relevant
- `tsdown` for package builds

Important: generated files are now treated as first-class tasks.

You should not need to remember ad hoc generate commands before building. Use the workspace tasks below and Turbo will run `codegen` where needed.

## Setup

Install dependencies:

```bash
pnpm install
```

## Common Commands

Run code generation across the workspace:

```bash
pnpm codegen:workspace
```

Run code generation only for affected packages:

```bash
pnpm codegen:affected
```

Build the workspace:

```bash
pnpm build:workspace
```

Typecheck the workspace:

```bash
pnpm typecheck:workspace
```

Test the workspace:

```bash
pnpm test:workspace
```

Run the workspace dev graph:

```bash
pnpm dev:workspace
```

Run only affected tasks through Turbo:

```bash
turbo run build --affected
turbo run test --affected
turbo run typecheck --affected
```

Run the demo app:

```bash
pnpm demo:dev
```

This runs workspace codegen first, then starts the demo app.

Build the demo app:

```bash
pnpm demo:build
```

Run style checks:

```bash
pnpm check:style
```

Auto-fix style issues:

```bash
pnpm fix
```

Dependency and dead-code checks:

```bash
pnpm knip
pnpm knip:files
pnpm knip:deps
pnpm deadfile
pnpm npm-check
```

Notes:

- `pnpm knip` is the primary workspace-aware unused code and dependency check.
- `pnpm deadfile` runs a repo wrapper that feeds the monorepo entrypoints into `deadfile`.
- `deadfile` is not workspace-aware in the way `knip` is, so expect exploratory output and some false positives on package internals.
- `pnpm npm-check` is configured for non-interactive outdated-package reporting (`--skip-unused`), since unused dependency detection is already covered better by `knip`.

## Package-Level Commands

Examples:

```bash
pnpm --filter @7play/ts-frontend build
pnpm --filter @7play/language-service build
pnpm --filter @7play/compiler test
pnpm --filter @7play/demo dev
```

Turbo can also scope by package:

```bash
turbo run build --filter=@7play/language-service
turbo run typecheck --filter=@7play/compiler
```

## Codegen

The following packages currently have explicit code generation:

- [packages/ts-frontend](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/ts-frontend)
  - generates [src/generated/runtime-types-source.generated.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/ts-frontend/src/generated/runtime-types-source.generated.ts)
- [packages/three-runtime](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/three-runtime)
  - generates files under [src/generated](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/three-runtime/src/generated)
- [packages/kaplay-runtime](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime)
  - generates [src/generated/kaplay-source.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/kaplay-runtime/src/generated/kaplay-source.ts)

You can still run them directly if needed:

```bash
pnpm --filter @7play/ts-frontend codegen
pnpm --filter @7play/three-runtime codegen
pnpm --filter @7play/kaplay-runtime codegen
```

But the normal path should be through Turbo-backed workspace tasks.

## Public Entry Points

Consumer-facing imports should go through package exports, for example:

```ts
import { createBrowserCompiler } from "@7play/api/browser";
import { compileWithEsbuild } from "@7play/api/esbuild";
import { compileSevenPlayTs } from "@7play/compiler";
```

Avoid deep imports into another package unless that subpath is explicitly exported.

## Demo Notes

- The demo embeds the browser compiler, Monaco, `esbuild-wasm`, and a worker-backed language service.
- The demo build currently emits large-chunk warnings because the browser compiler stack is heavy. The build still succeeds.
- Monaco language-service features in the demo now run off the main thread, but preview compilation is still expensive compared to a normal app.

## VS Code Extension

The extension package is:

- [packages/language-extension](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-extension)

Build it with:

```bash
pnpm --filter @7play/language-extension build
```

## Style Tooling

Linting and formatting use:

- `oxlint`
- `oxfmt`
- `lint-staged`
- `simple-git-hooks`

Pre-commit runs automatically on staged files.
