import {
  Mesh,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  MeshBasicMaterial,
  type Texture,
} from "three";
import type { ThreeRuntime } from "./types";
import { RuntimeFlags } from "./components/core";
import { ScreenRect, ScreenSpace, ScreenSprite } from "./components/screen";
import { addRuntimeCleanup } from "./cleanup";
import { addFrameSystem } from "./systems";
import { observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { resolveRuntimeString } from "./string-table";

type ScreenSpriteNode = {
  frameCount: number;
  material: MeshBasicMaterial;
  mesh: Mesh;
  texture?: Texture;
};

export function attachScreenSpace(runtime: ThreeRuntime): void {
  const screenSpriteQuery = queryRuntime([ScreenSpace, ScreenRect, ScreenSprite, RuntimeFlags]);
  const loader = new TextureLoader();
  const nodes = new Map<number, ScreenSpriteNode>();
  const { overlayScene } = runtime;

  const stopRemoveObserver = observeRuntimeOnRemove(runtime.world, ScreenSpace, (entity) => {
    disposeScreenNode(nodes.get(entity), overlayScene);
    nodes.delete(entity);
  });

  addRuntimeCleanup(runtime, () => {
    stopRemoveObserver();
    for (const node of nodes.values()) {
      disposeScreenNode(node, overlayScene);
    }
    nodes.clear();
  });

  addFrameSystem(runtime, () => {
    for (const entity of screenSpriteQuery(runtime.world)) {
      const node = ensureScreenSpriteNode(runtime, entity, overlayScene, nodes, loader);
      updateScreenSpriteNode(runtime, entity, node);
    }
  });
}

function ensureScreenSpriteNode(
  runtime: ThreeRuntime,
  entity: number,
  overlayScene: Scene,
  nodes: Map<number, ScreenSpriteNode>,
  loader: TextureLoader,
): ScreenSpriteNode {
  const existing = nodes.get(entity);
  if (existing) {
    return existing;
  }

  const material = new MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  material.toneMapped = false;
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  overlayScene.add(mesh);

  const node: ScreenSpriteNode = {
    frameCount: 1,
    material,
    mesh,
  };

  const source = resolveRuntimeString(runtime.world, ScreenSprite.source[entity]);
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

function updateScreenSpriteNode(
  runtime: ThreeRuntime,
  entity: number,
  node: ScreenSpriteNode,
): void {
  const width = ScreenRect.width[entity];
  const height = ScreenRect.height[entity];
  const anchorX = ScreenRect.anchorX[entity] || 0;
  const anchorY = ScreenRect.anchorY[entity] || 0;
  const left = ScreenRect.x[entity] - width * anchorX;
  const top = ScreenRect.y[entity] - height * anchorY;

  node.mesh.position.set(
    left + width / 2,
    runtime.renderer.domElement.clientHeight - top - height / 2,
    0,
  );
  node.mesh.scale.set(width, height, 1);
  node.mesh.visible = RuntimeFlags.visible[entity] === 1 && !!node.texture;
  node.mesh.renderOrder = ScreenRect.zIndex[entity] || 0;

  updateScreenSpriteAnimation(runtime, entity, node);
}

function updateScreenSpriteAnimation(
  runtime: ThreeRuntime,
  entity: number,
  node: ScreenSpriteNode,
): void {
  if (!node.texture) {
    return;
  }

  const frameWidth = ScreenSprite.frameWidth[entity];
  const frameHeight = ScreenSprite.frameHeight[entity];
  const fps = ScreenSprite.fps[entity];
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
  const frameWidth = ScreenSprite.frameWidth[entity];
  const image = texture.image as { width?: number } | undefined;
  if (!image?.width || frameWidth <= 0) {
    return 1;
  }
  return Math.max(1, Math.round(image.width / frameWidth));
}

function disposeScreenNode(node: ScreenSpriteNode | undefined, overlayScene: Scene): void {
  if (!node) {
    return;
  }
  overlayScene.remove(node.mesh);
  node.mesh.geometry.dispose();
  node.material.map?.dispose();
  node.material.dispose();
}
