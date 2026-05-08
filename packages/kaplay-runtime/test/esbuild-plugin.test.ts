import { describe, expect, it } from "vitest";

import { KAPLAY_MODULE_ID, KAPLAY_MODULE_NAMESPACE } from "@/kaplay/kaplay-module";
import type { OnLoadOptions, OnResolveArgs } from "esbuild";
import { createVirtualKaplayPlugin } from "@/esbuild-plugin";
import { kaplayModuleSource } from "@/generated/kaplay-source";

describe("kaplay-runtime/esbuild-plugin", () => {
  it("registers resolve and load hooks for the kaplay virtual module", async () => {
    const plugin = createVirtualKaplayPlugin();

    let onResolveCallback:
      | ((args: { path: string }) => { path: string; namespace: string } | undefined)
      | undefined;
    let onLoadCallback:
      | ((args: { path: string; namespace: string }) => {
          contents: string;
          loader: string;
        })
      | undefined;

    plugin.setup({
      onResolve(_options: OnResolveArgs, callback: typeof onResolveCallback) {
        onResolveCallback = callback;
      },
      onLoad(_options: OnLoadOptions, callback: typeof onLoadCallback) {
        onLoadCallback = callback;
      },
    } as never);

    expect(onResolveCallback).toBeDefined();
    expect(onLoadCallback).toBeDefined();

    const resolved = onResolveCallback?.({ path: KAPLAY_MODULE_ID });
    expect(resolved).toEqual({
      path: KAPLAY_MODULE_ID,
      namespace: KAPLAY_MODULE_NAMESPACE,
    });

    expect(onResolveCallback?.({ path: "not-kaplay" })).toBeUndefined();

    const loaded = await onLoadCallback?.({
      path: KAPLAY_MODULE_ID,
      namespace: KAPLAY_MODULE_NAMESPACE,
    });

    expect(loaded).toEqual({
      contents: kaplayModuleSource,
      loader: "js",
    });
  });

  it("ships a non-empty generated kaplay module source", () => {
    expect(kaplayModuleSource.length).toBeGreaterThan(1000);
    expect(kaplayModuleSource).toContain('name:"kaplay"');
    expect(kaplayModuleSource).toContain("export");
  });
});
