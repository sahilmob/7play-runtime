# 7play Runtime Workspace

This repository is a pnpm workspace for the 7play runtime project.

Current apps and packages:

- [apps/demo](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/apps/demo)
- [packages/core](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/core)
- [packages/compiler](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/compiler)
- [packages/templates](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/templates)
- [packages/language](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language)
- [packages/language-server](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language-server)

The KAPLAY-backed compiler currently lives in [packages/core](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/core).

Useful commands:

```bash
pnpm install
pnpm build
pnpm test
pnpm demo:dev
pnpm demo:build
```

## Embedded `kaplay`

The browser-side compiler uses a pre-generated KAPLAY source blob stored in [packages/core/src/generated/kaplay-source.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/core/src/generated/kaplay-source.ts:1).

Both the Node `esbuild` helper and the browser `esbuild-wasm` helper resolve:

```ts
import kaplay from "kaplay";
```

through an in-memory virtual module instead of the filesystem.

## Upgrading `kaplay`

1. Update the `kaplay` version in [package.json](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/package.json:1).
2. Run `pnpm install`.
3. Regenerate the embedded source blob with `pnpm run generate:kaplay-source`.
4. Rebuild the core package with `pnpm build`.

If `kaplay` changes in a way that affects browser compatibility, inspect [packages/core/src/kaplay/virtual-kaplay-plugin.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/core/src/kaplay/virtual-kaplay-plugin.ts:1).
