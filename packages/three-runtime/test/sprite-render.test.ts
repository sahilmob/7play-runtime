import { createWorld } from "bitecs";
import {
  ClampToEdgeWrapping,
  Group,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { createRuntimeEntityClaimRegistry } from "@/runtime/claim";
import { RuntimeFlags, Transform } from "@/runtime/components/core";
import { Sprite, SpriteSequence, Tint } from "@/runtime/components/render";
import { attachModelAssets } from "@/runtime/assets";
import { getRuntimeObject3D } from "@/runtime/core";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { createRuntimeObservationRegistry } from "@/runtime/observation";
import { attachSpriteRender } from "@/runtime/sprite-render";
import { createRuntimeStateSignalRegistry } from "@/runtime/state-signals";
import { internRuntimeString } from "@/runtime/string-table";
import { createRuntimeStreamRegistry } from "@/runtime/streams";
import { runRuntimeFrameSystems } from "@/runtime/systems";
import type { ThreeRuntime, ThreeRuntimeWorldState } from "@/runtime/types";

function createSpriteRenderTestRuntime() {
  const objects = new Map<number, Group>();
  const world = createWorld<ThreeRuntimeWorldState>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: new Vector3(),
      pointerScreenX: 0,
      pointerScreenY: 0,
      pointerDown: false,
      pointerPressed: false,
      pointerReleased: false,
      moveIntent: { x: 0, y: 0, active: false },
    },
    registry: {
      objects,
      getObject3D(entity) {
        return objects.get(entity);
      },
      registerObject3D(entity, object3D) {
        objects.set(entity, object3D as Group);
      },
      unregisterObject3D(entity) {
        const object3D = objects.get(entity);
        if (object3D?.parent) {
          object3D.parent.remove(object3D);
        }
        objects.delete(entity);
        return object3D;
      },
    },
    assets: {},
    spatial: {},
    cleanup: {
      cleanups: [],
      disposed: false,
    },
    destroy: {
      queued: new Map(),
    },
    systems: {
      frame: [],
      update: [],
    },
    transformWrites: {
      movement: { active: [], writer: [], x: [], y: [], z: [] },
      rotation: { active: [], writer: [], x: [], y: [], z: [] },
    },
    fsm: {
      definitions: [],
      ids: new Map(),
      instances: [],
      machineIds: [],
      lifecycleHooks: [],
      pendingRemoteEvents: [],
      transitionListeners: [],
    },
    stateSignals: createRuntimeStateSignalRegistry(),
    observations: createRuntimeObservationRegistry(),
    claims: createRuntimeEntityClaimRegistry(),
    instances: undefined as never,
    metadata: {
      runtimeObjectIndexes: [],
      runtimeObjectSlots: [],
      namedEntitySlots: [],
      entityNames: [],
      stringValues: [""],
      stringIds: new Map([["", 0]]),
    },
    repeatedRender: {
      initialized: false,
      owners: new Map(),
    },
    animation: {
      players: new Map(),
    },
    debug: {
      inspector: false,
      overlaps: false,
      overlapsVerbose: false,
      transformConflicts: false,
    },
    streams: createRuntimeStreamRegistry(),
  });
  world.instances = createRuntimeInstanceRegistry(world);

  const camera = new PerspectiveCamera(50, 1, 0.1, 1000);
  const runtime: ThreeRuntime = {
    world,
    space: "board2d",
    spatialProfile: {
      name: "board2d",
      projection: "orthographic",
      cameraOffset: [0, 0, 16],
      cameraUp: [0, 1, 0],
      orthographicHeight: 18,
      rotationAxis: "z",
      worldSpriteEuler: [0, 0, 0],
    },
    scene: new Scene(),
    overlayScene: new Scene(),
    camera,
    overlayCamera: camera as never,
    renderer: {
      domElement: {} as never,
    } as never,
    start() {},
    dispose() {},
  };

  return { runtime };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("three-runtime/sprite-render", () => {
  it("reloads world sprite textures when Sprite.source changes", async () => {
    const loadSpy = vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({} as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.source[entity] = internRuntimeString(runtime.world, "/sprite-a.png");

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);
    await new Promise((resolve) => setTimeout(resolve, 0));
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh;
    const spriteMaterial = spriteMesh.material as Mesh["material"] & {
      map?: Texture | null;
    };
    const firstTexture = spriteMaterial.map;

    Sprite.source[entity] = internRuntimeString(runtime.world, "/sprite-b.png");
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    expect(loadSpy).toHaveBeenNthCalledWith(
      1,
      "/sprite-a.png",
      expect.any(Function),
      undefined,
      expect.any(Function),
    );
    expect(loadSpy).toHaveBeenNthCalledWith(
      2,
      "/sprite-b.png",
      expect.any(Function),
      undefined,
      expect.any(Function),
    );
    expect(spriteMaterial.map).toBeInstanceOf(Texture);
    expect(spriteMaterial.map).not.toBe(firstTexture);
  });

  it("applies pixel-art settings to small runtime-loaded world sprites", async () => {
    vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({ width: 18, height: 18 } as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.source[entity] = internRuntimeString(runtime.world, "/pixel-red.png");

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh;
    const spriteMaterial = spriteMesh.material as Mesh["material"] & {
      map?: Texture | null;
    };
    const texture = spriteMaterial.map as Texture;

    expect(texture.colorSpace).toBe(SRGBColorSpace);
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.wrapS).toBe(ClampToEdgeWrapping);
    expect(texture.wrapT).toBe(ClampToEdgeWrapping);
    expect(texture.magFilter).toBe(NearestFilter);
    expect(texture.minFilter).toBe(NearestFilter);
    expect(spriteMaterial.map).toBe(texture);
  });

  it("keeps large runtime-loaded world sprites on default filtering", async () => {
    vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({ width: 1024, height: 32 } as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.source[entity] = internRuntimeString(runtime.world, "/belt-strip.png");

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh;
    const spriteMaterial = spriteMesh.material as Mesh["material"] & {
      map?: Texture | null;
    };
    const texture = spriteMaterial.map as Texture;

    expect(texture.colorSpace).toBe(SRGBColorSpace);
    expect(texture.generateMipmaps).toBe(true);
    expect(texture.magFilter).not.toBe(NearestFilter);
    expect(texture.minFilter).not.toBe(NearestFilter);
  });

  it("preserves world sprite aspect ratio from the source texture", async () => {
    vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({ width: 19, height: 34 } as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.source[entity] = internRuntimeString(runtime.world, "/pixel-red.png");

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh;

    expect(spriteMesh.scale.x).toBeCloseTo(19 / 34, 5);
    expect(spriteMesh.scale.y).toBeCloseTo(1, 5);
  });

  it("loads repeated world sprite sources per entity", async () => {
    const loadSpy = vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({} as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();

    for (let index = 0; index < 2; index += 1) {
      const entity = addRuntimeEntity(runtime.world);
      addRuntimeComponent(runtime.world, RuntimeFlags, entity);
      addRuntimeComponent(runtime.world, Transform, entity);
      addRuntimeComponent(runtime.world, Sprite, entity);
      runtime.world.registry.registerObject3D(entity, new Group());
      RuntimeFlags.alive[entity] = 1;
      RuntimeFlags.active[entity] = 1;
      RuntimeFlags.visible[entity] = 1;
      Sprite.align[entity] = -1;
      Sprite.source[entity] = internRuntimeString(runtime.world, "/pixel-red.png");
    }

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    expect(loadSpy).toHaveBeenCalledTimes(2);
  });

  it("keeps the live sprite material attached when global tint sync runs", async () => {
    vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({ width: 18, height: 18 } as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    addRuntimeComponent(runtime.world, Tint, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.source[entity] = internRuntimeString(runtime.world, "/pixel-red.png");
    Tint.color[entity] = internRuntimeString(runtime.world, "#ffffff");

    attachSpriteRender(runtime);
    attachModelAssets(runtime);
    runRuntimeFrameSystems(runtime);
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh & {
      userData: Record<string, unknown>;
    };
    const spriteMaterial = spriteMesh.material as Mesh["material"] & {
      map?: Texture | null;
    };

    expect(spriteMesh.userData.__7playSpriteMesh).toBe(true);
    expect(spriteMaterial.map).toBeInstanceOf(Texture);
  });

  it("animates sprite frame sequences from cached textures", async () => {
    const loadSpy = vi.spyOn(TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      const texture = new Texture({ width: 256, height: 256 } as HTMLImageElement);
      onLoad?.(texture);
      return texture as never;
    });
    const { runtime } = createSpriteRenderTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    addRuntimeComponent(runtime.world, RuntimeFlags, entity);
    addRuntimeComponent(runtime.world, Transform, entity);
    addRuntimeComponent(runtime.world, Sprite, entity);
    runtime.world.registry.registerObject3D(entity, new Group());
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    Sprite.align[entity] = -1;
    Sprite.fps[entity] = 10;
    SpriteSequence.sources[entity] = ["/belt-a.png", "/belt-b.png"];

    attachSpriteRender(runtime);
    runRuntimeFrameSystems(runtime);

    const object = getRuntimeObject3D(runtime, entity) as Group;
    const spriteMesh = object.children[0] as Mesh;
    const spriteMaterial = spriteMesh.material as Mesh["material"] & {
      map?: Texture | null;
    };
    for (let attempt = 0; attempt < 5 && !spriteMaterial.map; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      runRuntimeFrameSystems(runtime);
    }
    const firstTexture = spriteMaterial.map as Texture;

    runtime.world.time.elapsed = 0.11;
    runRuntimeFrameSystems(runtime);

    expect(loadSpy).toHaveBeenCalledTimes(2);
    expect(loadSpy).toHaveBeenNthCalledWith(
      1,
      "/belt-a.png",
      expect.any(Function),
      undefined,
      expect.any(Function),
    );
    expect(loadSpy).toHaveBeenNthCalledWith(
      2,
      "/belt-b.png",
      expect.any(Function),
      undefined,
      expect.any(Function),
    );
    expect(spriteMaterial.map).toBeInstanceOf(Texture);
    expect(spriteMaterial.map).not.toBe(firstTexture);
  });
});
