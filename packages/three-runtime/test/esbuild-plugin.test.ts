import { describe, expect, it } from "vitest";

import type { OnLoadOptions, OnResolveOptions } from "esbuild";
import { createVirtualThreeJsPlugin } from "@/esbuild-plugin";
import { threeRuntimeModuleSources } from "@/generated/three-runtime-sources";
import { threeRuntimeTsSources } from "@/generated/runtime-sources";
import {
  BITECS_MODULE_ID,
  BITECS_ROOT_MODULE,
  RXJS_MODULE_ID,
  RXJS_ROOT_MODULE,
  THREE_MESH_BVH_MODULE_ID,
  THREE_MESH_BVH_ROOT_MODULE,
  THREE_MODULE_ID,
  THREE_MODULE_NAMESPACE,
  THREE_ROOT_MODULE,
  TROIKA_THREE_TEXT_MODULE_ID,
  TROIKA_THREE_TEXT_ROOT_MODULE,
} from "@/three/three-module";

describe("three-runtime/esbuild-plugin", () => {
  it("registers resolve and load hooks for the three and bitecs virtual modules", async () => {
    const plugin = createVirtualThreeJsPlugin();

    const resolveHandlers: Array<{
      options: OnResolveOptions;
      callback: (args: {
        path: string;
        importer: string;
      }) => { path: string; namespace: string } | undefined;
    }> = [];
    const loadHandlers: Array<{
      options: OnLoadOptions;
      callback: (args: { path: string; namespace: string }) => {
        contents: string;
        loader: string;
      };
    }> = [];

    plugin.setup({
      onResolve(options: OnResolveOptions, callback: (typeof resolveHandlers)[number]["callback"]) {
        resolveHandlers.push({ options, callback });
      },
      onLoad(options: OnLoadOptions, callback: (typeof loadHandlers)[number]["callback"]) {
        loadHandlers.push({ options, callback });
      },
    } as never);

    expect(resolveHandlers.length).toBeGreaterThan(0);
    expect(loadHandlers.length).toBeGreaterThan(0);

    const resolve = (args: { path: string; importer: string }) =>
      resolveHandlers
        .filter(({ options }) => options.filter.test(args.path))
        .filter(
          ({ options }) =>
            options.namespace === undefined || options.namespace === THREE_MODULE_NAMESPACE,
        )
        .map(({ callback }) => callback(args))
        .find((result) => result !== undefined);
    const load = (args: { path: string; namespace: string }) =>
      loadHandlers
        .filter(
          ({ options }) =>
            options.filter.test(args.path) &&
            (options.namespace === undefined || options.namespace === args.namespace),
        )
        .map(({ callback }) => callback(args))
        .find((result) => result !== undefined);

    expect(resolve({ path: THREE_MODULE_ID, importer: "" })).toEqual({
      path: THREE_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(resolve({ path: BITECS_MODULE_ID, importer: "" })).toEqual({
      path: BITECS_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(resolve({ path: THREE_MESH_BVH_MODULE_ID, importer: "" })).toEqual({
      path: THREE_MESH_BVH_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(resolve({ path: TROIKA_THREE_TEXT_MODULE_ID, importer: "" })).toEqual({
      path: TROIKA_THREE_TEXT_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(resolve({ path: RXJS_MODULE_ID, importer: "" })).toEqual({
      path: RXJS_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(
      resolve({
        path: "../math/MathUtils.js",
        importer: "three/build/three.module.js",
      }),
    ).toEqual({
      path: "three/math/MathUtils.js",
      namespace: THREE_MODULE_NAMESPACE,
    });

    const loaded = await load({
      path: THREE_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    });

    expect(loaded).toEqual({
      contents: threeRuntimeModuleSources[THREE_ROOT_MODULE],
      loader: "js",
    });
  });

  it("ships a non-empty generated three runtime module graph", () => {
    expect(Object.keys(threeRuntimeModuleSources).length).toBeGreaterThan(5);
    expect(threeRuntimeModuleSources[THREE_ROOT_MODULE]).toContain("Vector3");
    expect(threeRuntimeModuleSources[BITECS_ROOT_MODULE]).toContain("addComponent");
    expect(threeRuntimeModuleSources[THREE_MESH_BVH_ROOT_MODULE]).toContain("ExtensionUtilities");
    expect(threeRuntimeModuleSources[TROIKA_THREE_TEXT_ROOT_MODULE]).toContain(
      "defineWorkerModule",
    );
    expect(threeRuntimeModuleSources[RXJS_ROOT_MODULE]).toContain("Observable");
    expect(threeRuntimeTsSources["@7play/three-runtime/runtime/core"]).toContain(
      `import { ChildOf } from "./relations";`,
    );
    expect(threeRuntimeTsSources["@7play/three-runtime/runtime/relations"]).toContain(
      "createRelation",
    );
    expect(threeRuntimeTsSources["@7play/three-runtime/runtime/relations"]).toContain("ChildOf");
  });
});
