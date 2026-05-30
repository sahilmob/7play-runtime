import {
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
} from "three";
import { Text as TroikaText } from "troika-three-text";
import type { ThreeRuntime } from "./types";
import { Position, Rotation, RuntimeFlags } from "./components/core";
import { Anchor, Follow, Overlay, Size, Space, Text } from "./components/overlay";
import { Sprite, SpriteSequence } from "./components/render";
import { addRuntimeCleanup } from "./cleanup";
import { addFrameSystem } from "./systems";
import { observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { getRuntimeObject3D } from "./core";
import { resolveRuntimeString } from "./string-table";
import { toRadians } from "../lib/helpers";

type OverlaySpriteNode = {
  frameCount: number;
  lastSource: string;
  lastSequenceKey: string;
  loadVersion: number;
  material: MeshBasicMaterial;
  mesh: Mesh;
  sequenceTextures?: Texture[];
  texture?: Texture;
};

type OverlayTextNode = {
  text: TroikaText;
  lastText: string;
  lastColor: string;
  lastFontSize: number;
  lastAlign: number;
  lastWidth: number;
  lastHeight: number;
};

export function attachOverlay(runtime: ThreeRuntime): void {
  const overlaySpriteQuery = queryRuntime([Space, Overlay, Size, Sprite, RuntimeFlags]);
  const overlayTextQuery = queryRuntime([Space, Overlay, Size, Text, RuntimeFlags]);
  const loader = new TextureLoader();
  const sequenceTextureCache = new Map<string, Promise<Texture>>();
  const spriteNodes = new Map<number, OverlaySpriteNode>();
  const textNodes = new Map<number, OverlayTextNode>();
  const { overlayScene } = runtime;

  const stopRemoveObserver = observeRuntimeOnRemove(runtime.world, Space, (entity) => {
    disposeOverlaySpriteNode(spriteNodes.get(entity), overlayScene);
    spriteNodes.delete(entity);
    disposeOverlayTextNode(textNodes.get(entity), overlayScene);
    textNodes.delete(entity);
  });

  addRuntimeCleanup(runtime, () => {
    stopRemoveObserver();
    for (const node of spriteNodes.values()) {
      disposeOverlaySpriteNode(node, overlayScene);
    }
    spriteNodes.clear();
    for (const node of textNodes.values()) {
      disposeOverlayTextNode(node, overlayScene);
    }
    textNodes.clear();
  });

  addFrameSystem(
    runtime,
    () => {
      for (const entity of overlaySpriteQuery(runtime.world)) {
        const node = ensureOverlaySpriteNode(overlayScene, spriteNodes, entity);
        syncOverlaySpriteTexture(runtime, entity, node, loader, sequenceTextureCache);
        updateOverlaySpriteNode(runtime, entity, node);
      }
      for (const entity of overlayTextQuery(runtime.world)) {
        const node = ensureOverlayTextNode(overlayScene, textNodes, entity);
        updateOverlayTextNode(runtime, entity, node);
      }
    },
    1000,
  );
}

function ensureOverlaySpriteNode(
  overlayScene: Scene,
  nodes: Map<number, OverlaySpriteNode>,
  entity: number,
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
    lastSource: "",
    lastSequenceKey: "",
    loadVersion: 0,
    material,
    mesh,
  };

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
  node.mesh.rotation.set(0, 0, toRadians(Rotation.z[entity] || 0));

  updateOverlaySpriteAnimation(runtime, entity, node);
}

function ensureOverlayTextNode(
  overlayScene: Scene,
  nodes: Map<number, OverlayTextNode>,
  entity: number,
): OverlayTextNode {
  const existing = nodes.get(entity);
  if (existing) {
    return existing;
  }

  const text = new TroikaText();
  text.color = "#ffffff";
  text.font = undefined;
  text.fontSize = 24;
  text.anchorX = "center";
  text.anchorY = "middle";
  text.textAlign = "center";
  text.depthOffset = -1;
  text.material.depthTest = false;
  text.material.depthWrite = false;
  text.material.transparent = true;
  text.material.toneMapped = false;
  text.frustumCulled = false;
  overlayScene.add(text);

  const node: OverlayTextNode = {
    text,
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

function updateOverlayTextNode(runtime: ThreeRuntime, entity: number, node: OverlayTextNode): void {
  if (Overlay.screen[entity] !== 1) {
    node.text.visible = false;
    return;
  }
  const rect = resolveOverlayRect(runtime, entity);
  if (!rect) {
    node.text.visible = false;
    return;
  }

  const text = resolveRuntimeString(runtime.world, Text.text[entity]);
  const color = resolveRuntimeString(runtime.world, Text.color[entity]) || "#ffffff";
  const fontSize = Text.fontSize[entity] || 24;
  const align = Text.align[entity] || 0;
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);

  if (
    text !== node.lastText ||
    color !== node.lastColor ||
    fontSize !== node.lastFontSize ||
    align !== node.lastAlign ||
    width !== node.lastWidth ||
    height !== node.lastHeight
  ) {
    node.text.text = text;
    node.text.color = color;
    node.text.fontSize = fontSize;
    node.text.maxWidth = width;
    node.text.textAlign = align === 1 ? "center" : align === 2 ? "right" : "left";
    node.text.anchorX = "center";
    node.text.anchorY = "middle";
    node.text.sync();
    node.lastText = text;
    node.lastColor = color;
    node.lastFontSize = fontSize;
    node.lastAlign = align;
    node.lastWidth = width;
    node.lastHeight = height;
  }

  node.text.position.set(
    rect.left + rect.width / 2,
    runtime.renderer.domElement.clientHeight - rect.top - rect.height / 2,
    0,
  );
  node.text.rotation.set(0, 0, toRadians(Rotation.z[entity] || 0));
  node.text.renderOrder = Overlay.zIndex[entity] || 0;
  node.text.visible = RuntimeFlags.visible[entity] === 1 && text.length > 0;
}

function updateOverlaySpriteAnimation(
  runtime: ThreeRuntime,
  entity: number,
  node: OverlaySpriteNode,
): void {
  if (!node.texture) {
    return;
  }

  if (node.sequenceTextures && node.sequenceTextures.length > 0) {
    const fps = Sprite.fps[entity];
    const frame =
      fps > 0 ? Math.floor(runtime.world.time.elapsed * fps) % node.sequenceTextures.length : 0;
    const currentTexture = node.sequenceTextures[frame]!;
    if (node.material.map !== currentTexture) {
      node.material.map = currentTexture;
      node.material.needsUpdate = true;
    }
    node.texture = currentTexture;
    currentTexture.repeat.set(1, 1);
    currentTexture.offset.set(0, 0);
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

function inferOverlayFrameCount(entity: number, texture: Texture): number {
  const frameWidth = Sprite.frameWidth[entity];
  const image = texture.image as { width?: number } | undefined;
  if (!image?.width || frameWidth <= 0) {
    return 1;
  }
  return Math.max(1, Math.round(image.width / frameWidth));
}

function syncOverlaySpriteTexture(
  runtime: ThreeRuntime,
  entity: number,
  node: OverlaySpriteNode,
  loader: TextureLoader,
  sequenceTextureCache: Map<string, Promise<Texture>>,
): void {
  const source = resolveRuntimeString(runtime.world, Sprite.source[entity]);
  const sequenceSources = resolveOverlaySpriteSequenceSources(entity);
  const nextSequenceKey = sequenceSources.join("\n");
  if (source === node.lastSource && nextSequenceKey === node.lastSequenceKey) {
    return;
  }

  node.lastSource = source;
  node.lastSequenceKey = nextSequenceKey;
  node.loadVersion += 1;
  const loadVersion = node.loadVersion;

  if (node.texture && !node.sequenceTextures?.includes(node.texture)) {
    node.texture.dispose();
  }
  node.texture = undefined;
  node.sequenceTextures = undefined;
  node.frameCount = 1;
  node.material.map = null;
  node.material.needsUpdate = true;

  if (sequenceSources.length > 0) {
    Promise.all(
      sequenceSources.map((frameSource) =>
        loadOverlaySequenceTexture(frameSource, loader, sequenceTextureCache),
      ),
    )
      .then((textures) => {
        if (loadVersion !== node.loadVersion) {
          return;
        }
        node.sequenceTextures = textures;
        node.frameCount = textures.length;
        node.texture = textures[0];
        node.material.map = textures[0] ?? null;
        node.material.needsUpdate = true;
      })
      .catch(() => {
        if (loadVersion !== node.loadVersion) {
          return;
        }
        node.texture = undefined;
        node.sequenceTextures = undefined;
        node.frameCount = 1;
        node.material.map = null;
        node.material.needsUpdate = true;
      });
    return;
  }

  if (!source) {
    return;
  }

  loader.load(
    source,
    (texture) => {
      if (loadVersion !== node.loadVersion) {
        texture.dispose();
        return;
      }
      node.texture = texture;
      configureOverlaySpriteTexture(texture);
      node.material.map = texture;
      node.material.needsUpdate = true;
      node.frameCount = inferOverlayFrameCount(entity, texture);
    },
    undefined,
    () => {
      if (loadVersion !== node.loadVersion) {
        return;
      }
      node.texture = undefined;
      node.sequenceTextures = undefined;
      node.frameCount = 1;
      node.material.map = null;
      node.material.needsUpdate = true;
    },
  );
}

function resolveOverlaySpriteSequenceSources(entity: number): string[] {
  const sources = SpriteSequence.sources[entity];
  if (!Array.isArray(sources)) {
    return [];
  }
  return sources.filter((value): value is string => typeof value === "string" && value.length > 0);
}

function configureOverlaySpriteTexture(texture: Texture): void {
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
}

function loadOverlaySequenceTexture(
  source: string,
  loader: TextureLoader,
  cache: Map<string, Promise<Texture>>,
): Promise<Texture> {
  const cached = cache.get(source);
  if (cached) {
    return cached;
  }

  const pending = new Promise<Texture>((resolve, reject) => {
    loader.load(
      source,
      (texture) => {
        configureOverlaySpriteTexture(texture);
        resolve(texture);
      },
      undefined,
      reject,
    );
  }).catch((error) => {
    cache.delete(source);
    throw error;
  });

  cache.set(source, pending);
  return pending;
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

function disposeOverlaySpriteNode(node: OverlaySpriteNode | undefined, overlayScene: Scene): void {
  if (!node) {
    return;
  }
  overlayScene.remove(node.mesh);
  node.mesh.geometry.dispose();
  if (!node.sequenceTextures?.includes(node.material.map as Texture)) {
    node.material.map?.dispose();
  }
  node.material.dispose();
}

function disposeOverlayTextNode(node: OverlayTextNode | undefined, overlayScene: Scene): void {
  if (!node) {
    return;
  }
  overlayScene.remove(node.text);
  node.text.dispose();
}

const __screenWorld = new Vector3();
