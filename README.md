# 7play Runtime

This package compiles schema input into an HTML string.

The browser-oriented compile path does not read or write bundle files. Instead, it generates JavaScript in memory and injects it into an HTML template string.

## Embedded `kaplay`

To make browser-side compilation work without `node_modules` or filesystem access, the package ships a pre-generated `kaplay` module source blob in [src/generated/kaplay-source.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/src/generated/kaplay-source.ts:1).

Both the Node `esbuild` helper and the browser `esbuild-wasm` helper resolve:

```ts
import kaplay from "kaplay";
```

through an in-memory virtual module instead of the filesystem.

## Upgrading `kaplay`

When upgrading `kaplay`, regenerate the embedded source blob and rebuild the package.

Steps:

1. Update the `kaplay` version in [package.json](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/package.json:1).
2. Install dependencies:

```bash
pnpm install
```

3. Regenerate the embedded source blob:

```bash
pnpm run generate:kaplay-source
```

4. Rebuild the package:

```bash
pnpm build
```

5. Optionally smoke test the Node bundler path:

```bash
node --input-type=module -e "import { compile, bundleJsToHtmlWithEsbuild } from './dist/index.mjs'; const schema={root:{**background**:'red'},entities:[],sprites:[]}; const result=await compile(schema,{bundleJsToHtml:bundleJsToHtmlWithEsbuild}); console.log('html' in result);"
```

If `kaplay` changes in a way that affects browser compatibility, the first place to inspect is [src/virtual-kaplay-plugin.ts](/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/src/virtual-kaplay-plugin.ts:1), since that is what injects the embedded module into the bundler.
