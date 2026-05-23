import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import { addRuntimeCleanup } from "./cleanup";
import { hasRuntimeComponent, observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { RuntimeFlags, Transform } from "./components/core";
import { Sprite, Tint } from "./components/render";
import { Space } from "./components/overlay";
import { getRuntimeObject3D } from "./core";
import { resolveRuntimeString } from "./string-table";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";

type WorldSpriteNode = {
  frameCount: number;
  material: MeshBasicMaterial;
  mesh: Mesh;
  texture?: Texture;
};

const SPRITE_ALIGN_GROUND = 0;
const SPRITE_ALIGN_VERTICAL = 1;
const SPRITE_ALIGN_PROFILE = -1;
const GROUND_EULER: readonly [number, number, number] = [-Math.PI / 2, 0, 0];
const VERTICAL_EULER: readonly [number, number, number] = [0, 0, 0];

export function attachSpriteRender(runtime: ThreeRuntime): void {
  const spriteQuery = queryRuntime([Sprite, Transform, RuntimeFlags]);
  const loader = new TextureLoader();
  const nodes = new Map<number, WorldSpriteNode>();

  const stopSpriteRemoveObserver = observeRuntimeOnRemove(runtime.world, Sprite, (entity) => {
    disposeWorldSpriteNode(nodes.get(entity));
    nodes.delete(entity);
  });

  addRuntimeCleanup(runtime, () => {
    stopSpriteRemoveObserver();
    for (const node of nodes.values()) {
      disposeWorldSpriteNode(node);
    }
    nodes.clear();
  });

  addFrameSystem(runtime, () => {
    for (const entity of spriteQuery(runtime.world)) {
      if (hasRuntimeComponent(runtime.world, entity, Space)) {
        continue;
      }
      const node = ensureWorldSpriteNode(runtime, entity, nodes, loader);
      updateWorldSpriteNode(runtime, entity, node);
    }
  });
}

function ensureWorldSpriteNode(
  runtime: ThreeRuntime,
  entity: number,
  nodes: Map<number, WorldSpriteNode>,
  loader: TextureLoader,
): WorldSpriteNode {
  const existing = nodes.get(entity);
  if (existing) {
    return existing;
  }

  const parent = getRuntimeObject3D(runtime, entity);
  if (!parent) {
    throw new Error(`Missing Object3D for sprite entity ${entity}`);
  }

  const material = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  material.toneMapped = false;
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.rotation.set(...resolveWorldSpriteEuler(runtime, entity));
  parent.add(mesh);

  const node: WorldSpriteNode = {
    frameCount: 1,
    material,
    mesh,
  };

  const source = resolveRuntimeString(runtime.world, Sprite.source[entity]);
  if (source) {
    loader.load(source, (texture) => {
      node.texture = texture;
      texture.colorSpace = SRGBColorSpace;
      material.map = texture;
      material.needsUpdate = true;
      node.frameCount = inferFrameCount(entity, texture);
    });
  }

  nodes.set(entity, node);
  return node;
}

function updateWorldSpriteNode(runtime: ThreeRuntime, entity: number, node: WorldSpriteNode): void {
  node.mesh.visible = RuntimeFlags.visible[entity] === 1 && !!node.texture;
  node.mesh.rotation.set(...resolveWorldSpriteEuler(runtime, entity));

  const tint = resolveRuntimeString(runtime.world, Tint.color[entity]) || "#ffffff";
  node.material.color.set(tint);

  if (!node.texture) {
    return;
  }

  const frameWidth = Sprite.frameWidth[entity];
  const frameHeight = Sprite.frameHeight[entity];
  const fps = Sprite.fps[entity];
  if (frameWidth > 0 && frameHeight > 0 && fps > 0 && node.frameCount > 0) {
    const frame = Math.floor(runtime.world.time.elapsed * fps) % node.frameCount;
    node.texture.repeat.set(1 / node.frameCount, 1);
    node.texture.offset.set(frame / node.frameCount, 0);
    return;
  }

  node.texture.repeat.set(1, 1);
  node.texture.offset.set(0, 0);
}

function inferFrameCount(entity: number, texture: Texture): number {
  const frameWidth = Sprite.frameWidth[entity];
  const image = texture.image as { width?: number } | undefined;
  if (!image?.width || frameWidth <= 0) {
    return 1;
  }
  return Math.max(1, Math.round(image.width / frameWidth));
}

function resolveWorldSpriteEuler(
  runtime: ThreeRuntime,
  entity: number,
): readonly [number, number, number] {
  switch (Sprite.align[entity]) {
    case SPRITE_ALIGN_GROUND:
      return GROUND_EULER;
    case SPRITE_ALIGN_VERTICAL:
      return VERTICAL_EULER;
    case SPRITE_ALIGN_PROFILE:
    default:
      return runtime.spatialProfile.worldSpriteAlign === "vertical" ? VERTICAL_EULER : GROUND_EULER;
  }
}

function disposeWorldSpriteNode(node: WorldSpriteNode | undefined): void {
  if (!node) {
    return;
  }

  node.mesh.parent?.remove(node.mesh);
  node.mesh.geometry.dispose();
  node.material.map?.dispose();
  node.material.dispose();
}
