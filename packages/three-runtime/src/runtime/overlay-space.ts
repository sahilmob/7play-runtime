import {
  CanvasTexture,
  Mesh,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  MeshBasicMaterial,
  type Texture,
  Vector3,
} from "three";
import type { ThreeRuntime } from "./types";
import { Position, Rotation, RuntimeFlags } from "./components/core";
import { Anchor, Follow, Overlay, Size, Space, Text } from "./components/overlay";
import { Sprite } from "./components/render";
import { addRuntimeCleanup } from "./cleanup";
import { addFrameSystem } from "./systems";
import { observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { getRuntimeObject3D } from "./core";
import { resolveRuntimeString } from "./string-table";

type OverlaySpriteNode = {
  frameCount: number;
  material: MeshBasicMaterial;
  mesh: Mesh;
  texture?: Texture;
};

type OverlayTextNode = {
  material: MeshBasicMaterial;
  mesh: Mesh;
  texture: CanvasTexture;
  slot: number;
  lastText: string;
  lastColor: string;
  lastFontSize: number;
  lastAlign: number;
  lastWidth: number;
  lastHeight: number;
};

type TextAtlas = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  texture: CanvasTexture;
  cols: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  nextSlot: number;
  freeSlots: number[];
};

export function attachOverlay(runtime: ThreeRuntime): void {
  const overlaySpriteQuery = queryRuntime([Space, Overlay, Size, Sprite, RuntimeFlags]);
  const overlayTextQuery = queryRuntime([Space, Overlay, Size, Text, RuntimeFlags]);
  const loader = new TextureLoader();
  const spriteNodes = new Map<number, OverlaySpriteNode>();
  const textNodes = new Map<number, OverlayTextNode>();
  const textAtlas = createTextAtlas();
  const { overlayScene } = runtime;

  const stopRemoveObserver = observeRuntimeOnRemove(runtime.world, Space, (entity) => {
    disposeOverlaySpriteNode(spriteNodes.get(entity), overlayScene);
    spriteNodes.delete(entity);
    disposeOverlayTextNode(textNodes.get(entity), overlayScene, textAtlas);
    textNodes.delete(entity);
  });

  addRuntimeCleanup(runtime, () => {
    stopRemoveObserver();
    for (const node of spriteNodes.values()) {
      disposeOverlaySpriteNode(node, overlayScene);
    }
    spriteNodes.clear();
    for (const node of textNodes.values()) {
      disposeOverlayTextNode(node, overlayScene, textAtlas);
    }
    textNodes.clear();
    textAtlas.texture.dispose();
  });

  addFrameSystem(runtime, () => {
    for (const entity of overlaySpriteQuery(runtime.world)) {
      const node = ensureOverlaySpriteNode(runtime, entity, overlayScene, spriteNodes, loader);
      updateOverlaySpriteNode(runtime, entity, node);
    }
    for (const entity of overlayTextQuery(runtime.world)) {
      const node = ensureOverlayTextNode(overlayScene, textNodes, entity, textAtlas);
      updateOverlayTextNode(runtime, entity, node, textAtlas, textNodes.values());
    }
  });
}

function ensureOverlaySpriteNode(
  runtime: ThreeRuntime,
  entity: number,
  overlayScene: Scene,
  nodes: Map<number, OverlaySpriteNode>,
  loader: TextureLoader,
): OverlaySpriteNode {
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

  const node: OverlaySpriteNode = {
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

function updateOverlaySpriteNode(
  runtime: ThreeRuntime,
  entity: number,
  node: OverlaySpriteNode,
): void {
  if (Overlay.screen[entity] !== 1) {
    node.mesh.visible = false;
    return;
  }
  const rect = resolveOverlayRect(runtime, entity);
  if (!rect) {
    node.mesh.visible = false;
    return;
  }

  node.mesh.position.set(
    rect.left + rect.width / 2,
    runtime.renderer.domElement.clientHeight - rect.top - rect.height / 2,
    0,
  );
  node.mesh.scale.set(rect.width, rect.height, 1);
  node.mesh.visible = RuntimeFlags.visible[entity] === 1 && !!node.texture;
  node.mesh.renderOrder = Overlay.zIndex[entity] || 0;
  node.mesh.rotation.set(0, 0, Rotation.z[entity] || 0);

  updateOverlaySpriteAnimation(runtime, entity, node);
}

function ensureOverlayTextNode(
  overlayScene: Scene,
  nodes: Map<number, OverlayTextNode>,
  entity: number,
  atlas: TextAtlas,
): OverlayTextNode {
  const existing = nodes.get(entity);
  if (existing) {
    return existing;
  }
  const slot = allocateTextAtlasSlot(atlas, nodes.values());
  const texture = atlas.texture.clone();
  texture.needsUpdate = true;
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  material.toneMapped = false;
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  overlayScene.add(mesh);

  const node: OverlayTextNode = {
    material,
    mesh,
    texture,
    slot,
    lastText: "",
    lastColor: "",
    lastFontSize: -1,
    lastAlign: -1,
    lastWidth: -1,
    lastHeight: -1,
  };
  nodes.set(entity, node);
  return node;
}

function updateOverlayTextNode(
  runtime: ThreeRuntime,
  entity: number,
  node: OverlayTextNode,
  atlas: TextAtlas,
  allNodes: Iterable<OverlayTextNode>,
): void {
  if (Overlay.screen[entity] !== 1) {
    node.mesh.visible = false;
    return;
  }
  const rect = resolveOverlayRect(runtime, entity);
  if (!rect) {
    node.mesh.visible = false;
    return;
  }

  const text = resolveRuntimeString(runtime.world, Text.text[entity]);
  const color = resolveRuntimeString(runtime.world, Text.color[entity]) || "#ffffff";
  const fontSize = Text.fontSize[entity] || 24;
  const align = Text.align[entity] || 0;
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));

  if (
    text !== node.lastText ||
    color !== node.lastColor ||
    fontSize !== node.lastFontSize ||
    align !== node.lastAlign ||
    width !== node.lastWidth ||
    height !== node.lastHeight
  ) {
    ensureTextAtlasCapacity(atlas, allNodes, width, height);
    drawOverlayText(atlas, node, text, color, fontSize, align, width, height);
    node.lastText = text;
    node.lastColor = color;
    node.lastFontSize = fontSize;
    node.lastAlign = align;
    node.lastWidth = width;
    node.lastHeight = height;
  }

  node.mesh.position.set(
    rect.left + rect.width / 2,
    runtime.renderer.domElement.clientHeight - rect.top - rect.height / 2,
    0,
  );
  node.mesh.scale.set(rect.width, rect.height, 1);
  node.mesh.renderOrder = Overlay.zIndex[entity] || 0;
  node.mesh.rotation.set(0, 0, Rotation.z[entity] || 0);
  node.mesh.visible = RuntimeFlags.visible[entity] === 1 && text.length > 0;
}

function updateOverlaySpriteAnimation(
  runtime: ThreeRuntime,
  entity: number,
  node: OverlaySpriteNode,
): void {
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

function resolveOverlayRect(
  runtime: ThreeRuntime,
  entity: number,
): { left: number; top: number; width: number; height: number } | null {
  const width = Size.width[entity];
  const height = Size.height[entity];

  if (hasOverlayFollowTarget(entity)) {
    const target = Follow.target[entity];
    const object = getRuntimeObject3D(runtime, target);
    if (!object) {
      return null;
    }
    const projected = object.getWorldPosition(__screenWorld).project(runtime.camera);
    const centerX = (projected.x + 1) * 0.5 * runtime.renderer.domElement.clientWidth;
    const centerY = (1 - projected.y) * 0.5 * runtime.renderer.domElement.clientHeight;
    const x = centerX + Position.x[entity];
    const y = centerY + Position.y[entity];
    return {
      left: x - width * (Anchor.x[entity] || 0),
      top: y - height * (Anchor.y[entity] || 0),
      width,
      height,
    };
  }

  const anchorX = Anchor.x[entity] || 0;
  const anchorY = Anchor.y[entity] || 0;
  return {
    left: Position.x[entity] - width * anchorX,
    top: Position.y[entity] - height * anchorY,
    width,
    height,
  };
}

function hasOverlayFollowTarget(entity: number): boolean {
  return Follow.target[entity] !== undefined && Follow.target[entity] >= 0;
}

function drawOverlayText(
  atlas: TextAtlas,
  node: OverlayTextNode,
  text: string,
  color: string,
  fontSize: number,
  align: number,
  width: number,
  height: number,
): void {
  const ctx = atlas.context;
  const slotLeft = (node.slot % atlas.cols) * atlas.cellWidth;
  const slotTop = Math.floor(node.slot / atlas.cols) * atlas.cellHeight;
  ctx.clearRect(slotLeft, slotTop, atlas.cellWidth, atlas.cellHeight);
  ctx.fillStyle = color;
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = align === 1 ? "center" : align === 2 ? "right" : "left";
  const x = align === 1 ? width / 2 : align === 2 ? width - 4 : 4;
  ctx.fillText(text, slotLeft + x, slotTop + height / 2);
  updateAtlasTextureWindow(atlas, node, width, height);
}

function disposeOverlaySpriteNode(node: OverlaySpriteNode | undefined, overlayScene: Scene): void {
  if (!node) {
    return;
  }
  overlayScene.remove(node.mesh);
  node.mesh.geometry.dispose();
  node.material.map?.dispose();
  node.material.dispose();
}

function disposeOverlayTextNode(
  node: OverlayTextNode | undefined,
  overlayScene: Scene,
  atlas: TextAtlas,
): void {
  if (!node) {
    return;
  }
  clearTextAtlasSlot(atlas, node.slot);
  atlas.freeSlots.push(node.slot);
  overlayScene.remove(node.mesh);
  node.mesh.geometry.dispose();
  node.texture.dispose();
  node.material.dispose();
}

function createTextAtlas(): TextAtlas {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Shared text atlas canvas context could not be created.");
  }
  const atlas: TextAtlas = {
    canvas,
    context,
    texture: new CanvasTexture(canvas),
    cols: 4,
    rows: 1,
    cellWidth: 256,
    cellHeight: 64,
    nextSlot: 0,
    freeSlots: [],
  };
  atlas.texture.colorSpace = SRGBColorSpace;
  resizeTextAtlasCanvas(atlas);
  return atlas;
}

function allocateTextAtlasSlot(atlas: TextAtlas, nodes: Iterable<OverlayTextNode>): number {
  const reused = atlas.freeSlots.pop();
  if (reused !== undefined) {
    return reused;
  }
  const slot = atlas.nextSlot;
  atlas.nextSlot += 1;
  const neededRows = Math.max(1, Math.ceil(atlas.nextSlot / atlas.cols));
  if (neededRows > atlas.rows) {
    atlas.rows = neededRows;
    resizeTextAtlasCanvas(atlas);
    redrawTextAtlas(atlas, nodes);
  }
  return slot;
}

function clearTextAtlasSlot(atlas: TextAtlas, slot: number): void {
  const slotLeft = (slot % atlas.cols) * atlas.cellWidth;
  const slotTop = Math.floor(slot / atlas.cols) * atlas.cellHeight;
  atlas.context.clearRect(slotLeft, slotTop, atlas.cellWidth, atlas.cellHeight);
  atlas.texture.needsUpdate = true;
}

function ensureTextAtlasCapacity(
  atlas: TextAtlas,
  nodes: Iterable<OverlayTextNode>,
  width: number,
  height: number,
): void {
  const nextCellWidth = width > atlas.cellWidth ? roundAtlasCellExtent(width) : atlas.cellWidth;
  const nextCellHeight =
    height > atlas.cellHeight ? roundAtlasCellExtent(height) : atlas.cellHeight;
  if (nextCellWidth === atlas.cellWidth && nextCellHeight === atlas.cellHeight) {
    return;
  }

  atlas.cellWidth = nextCellWidth;
  atlas.cellHeight = nextCellHeight;
  resizeTextAtlasCanvas(atlas);
  redrawTextAtlas(atlas, nodes);
}

function resizeTextAtlasCanvas(atlas: TextAtlas): void {
  atlas.canvas.width = atlas.cols * atlas.cellWidth;
  atlas.canvas.height = atlas.rows * atlas.cellHeight;
  atlas.texture.needsUpdate = true;
}

function redrawTextAtlas(atlas: TextAtlas, nodes: Iterable<OverlayTextNode>): void {
  for (const node of nodes) {
    updateAtlasTextureWindow(
      atlas,
      node,
      Math.max(1, node.lastWidth),
      Math.max(1, node.lastHeight),
    );
    if (node.lastFontSize >= 0) {
      drawOverlayText(
        atlas,
        node,
        node.lastText,
        node.lastColor,
        node.lastFontSize,
        node.lastAlign,
        Math.max(1, node.lastWidth),
        Math.max(1, node.lastHeight),
      );
    }
  }
}

function updateAtlasTextureWindow(
  atlas: TextAtlas,
  node: OverlayTextNode,
  width: number,
  height: number,
): void {
  const slotCol = node.slot % atlas.cols;
  const slotRow = Math.floor(node.slot / atlas.cols);
  node.texture.repeat.set(width / atlas.canvas.width, height / atlas.canvas.height);
  node.texture.offset.set(
    (slotCol * atlas.cellWidth) / atlas.canvas.width,
    1 - (slotRow * atlas.cellHeight + height) / atlas.canvas.height,
  );
  node.texture.needsUpdate = true;
  atlas.texture.needsUpdate = true;
}

function roundAtlasCellExtent(value: number): number {
  let size = 64;
  while (size < value + 8) {
    size *= 2;
  }
  return size;
}

const __screenWorld = new Vector3();
