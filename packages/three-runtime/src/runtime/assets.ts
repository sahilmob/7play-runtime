import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import {
  AnimationMixer,
  BufferGeometry,
  Color,
  LoopRepeat,
  Mesh,
  type AnimationClip,
  type Object3D,
} from "three";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";
import type { ThreeRuntime } from "./types";
import { AnimationSelection } from "./components/animation";
import { Transform } from "./components/core";
import { ModelRef, Tint } from "./components/render";
import { getRuntimeObject3D } from "./core";
import { addRuntimeCleanup } from "./cleanup";
import {
  hasRuntimeComponent,
  observeRuntimeOnAdd,
  observeRuntimeOnRemove,
  queryRuntime,
} from "./bitecs";
import { addFrameSystem } from "./systems";
import { resolveRuntimeString } from "./string-table";

export function attachModelAssets(runtime: ThreeRuntime): void {
  BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  Mesh.prototype.raycast = acceleratedRaycast;

  const gltfLoader = new GLTFLoader();
  const modelAssets: Record<string, { animations: AnimationClip[]; scene: Object3D }> = {};
  const animatedEntities = queryRuntime([ModelRef, AnimationSelection]);
  const tintedEntities = queryRuntime([Tint]);
  const tintedMaterials = new WeakSet<object>();

  const clearAnimationPlayer = (entity: number) => {
    const player = runtime.world.animation.players.get(entity);
    if (!player) {
      return;
    }
    player.mixer.stopAllAction();
    runtime.world.animation.players.delete(entity);
  };

  const syncAnimationPlayer = (entity: number) => {
    const object = getRuntimeObject3D(runtime, entity);
    const sourceLabel = resolveRuntimeString(runtime.world, AnimationSelection.source[entity]);
    const label = sourceLabel || resolveRuntimeString(runtime.world, ModelRef.label[entity]);
    const asset = label ? modelAssets[label] : undefined;
    if (
      !object ||
      !asset ||
      !hasRuntimeComponent(runtime.world, entity, AnimationSelection) ||
      asset.animations.length === 0
    ) {
      clearAnimationPlayer(entity);
      return;
    }

    const root = object.children[0];
    if (!root) {
      clearAnimationPlayer(entity);
      return;
    }

    const existing = runtime.world.animation.players.get(entity);
    if (existing?.root === root) {
      return;
    }

    clearAnimationPlayer(entity);
    runtime.world.animation.players.set(entity, {
      actions: new Map(),
      mixer: new AnimationMixer(root),
      root,
    });
  };

  const playSelectedClip = (entity: number) => {
    const player = runtime.world.animation.players.get(entity);
    if (!player) {
      return;
    }

    const sourceLabel = resolveRuntimeString(runtime.world, AnimationSelection.source[entity]);
    const assetLabel = sourceLabel || resolveRuntimeString(runtime.world, ModelRef.label[entity]);
    const asset = assetLabel ? modelAssets[assetLabel] : undefined;
    const nextClip = resolveRuntimeString(runtime.world, AnimationSelection.clip[entity]);
    if (!asset || !nextClip || nextClip === player.currentClip) {
      return;
    }

    const clip = asset.animations.find((candidate) => candidate.name === nextClip);
    if (!clip) {
      return;
    }

    let nextAction = player.actions.get(nextClip);
    if (!nextAction) {
      nextAction = player.mixer.clipAction(clip);
      if (!nextAction) {
        return;
      }
      nextAction.setLoop(LoopRepeat, Infinity);
      player.actions.set(nextClip, nextAction);
    }

    const previousAction =
      player.currentClip !== undefined ? player.actions.get(player.currentClip) : undefined;
    const fade = AnimationSelection.fade[entity] || 0;

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.clampWhenFinished = false;
    if (previousAction && previousAction !== nextAction) {
      if (fade > 0) {
        nextAction.crossFadeFrom(previousAction, fade, false);
      } else {
        previousAction.stop();
      }
    }
    nextAction.play();
    player.currentClip = nextClip;
  };

  const cloneTintMaterial = <
    T extends {
      clone?: () => T;
      color?: { set: (value: Color | string) => void };
      needsUpdate?: boolean;
    },
  >(
    material: T,
    tint: string,
  ): T => {
    const nextMaterial = tintedMaterials.has(material)
      ? material
      : (material.clone?.() ?? material);
    tintedMaterials.add(nextMaterial);
    nextMaterial.color?.set(tint);
    nextMaterial.needsUpdate = true;
    return nextMaterial;
  };

  const syncTint = (entity: number) => {
    const object = getRuntimeObject3D(runtime, entity);
    if (!object || !hasRuntimeComponent(runtime.world, entity, Tint)) {
      return;
    }
    const tint = resolveRuntimeString(runtime.world, Tint.color[entity]);
    if (!tint) {
      return;
    }
    object.traverse((node: Object3D) => {
      const mesh = node as Mesh & {
        material?:
          | {
              clone?: () => unknown;
              color?: { set: (value: Color | string) => void };
              needsUpdate?: boolean;
            }
          | Array<{
              clone?: () => unknown;
              color?: { set: (value: Color | string) => void };
              needsUpdate?: boolean;
            }>;
      };
      if (!mesh.isMesh || !mesh.material) {
        return;
      }
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((material) => cloneTintMaterial(material, tint));
        return;
      }
      mesh.material = cloneTintMaterial(mesh.material, tint);
    });
  };

  const stopTransformObserver = observeRuntimeOnAdd(runtime.world, Transform, (entity) => {
    const object = getRuntimeObject3D(runtime, entity);
    if (!object) {
      return;
    }
    prepareSpatialQueries(object);
  });
  const stopModelRefObserver = observeRuntimeOnAdd(runtime.world, ModelRef, (entity) => {
    const object = getRuntimeObject3D(runtime, entity);
    const label = resolveRuntimeString(runtime.world, ModelRef.label[entity]);
    const asset = label ? modelAssets[label] : undefined;
    if (!object || !asset) {
      return;
    }
    clearAnimationPlayer(entity);
    object.clear();
    const model = cloneSkinned(asset.scene);
    prepareSpatialQueries(model);
    object.add(model);
    syncTint(entity);
    syncAnimationPlayer(entity);
  });
  const stopTintObserver = observeRuntimeOnAdd(runtime.world, Tint, (entity) => {
    syncTint(entity);
  });
  const stopAnimationSelectionAddObserver = observeRuntimeOnAdd(
    runtime.world,
    AnimationSelection,
    (entity) => {
      syncAnimationPlayer(entity);
    },
  );
  const stopModelRefRemoveObserver = observeRuntimeOnRemove(runtime.world, ModelRef, (entity) => {
    clearAnimationPlayer(entity);
  });
  const stopAnimationSelectionRemoveObserver = observeRuntimeOnRemove(
    runtime.world,
    AnimationSelection,
    (entity) => {
      clearAnimationPlayer(entity);
    },
  );

  addFrameSystem(runtime, () => {
    for (const entity of animatedEntities(runtime.world)) {
      syncAnimationPlayer(entity);
      playSelectedClip(entity);
      runtime.world.animation.players.get(entity)?.mixer.update(runtime.world.time.delta);
    }
    for (const entity of tintedEntities(runtime.world)) {
      syncTint(entity);
    }
  });

  runtime.world.assets.modelAssets = modelAssets;
  runtime.world.assets.loadModelAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        const asset = await gltfLoader.loadAsync(url);
        modelAssets[name] = {
          animations: asset.animations,
          scene: asset.scene,
        };
      }),
    );
  };

  addRuntimeCleanup(runtime, () => {
    stopTransformObserver();
    stopModelRefObserver();
    stopAnimationSelectionAddObserver();
    stopTintObserver();
    stopModelRefRemoveObserver();
    stopAnimationSelectionRemoveObserver();
    for (const entity of runtime.world.animation.players.keys()) {
      clearAnimationPlayer(entity);
    }
    for (const asset of Object.values(modelAssets)) {
      disposeObjectResources(asset.scene);
    }
    for (const key of Object.keys(modelAssets)) {
      delete modelAssets[key];
    }
    runtime.world.assets.modelAssets = undefined;
    runtime.world.assets.loadModelAssets = undefined;
  });
}

function prepareSpatialQueries(object: Object3D) {
  object.traverse((node: Object3D) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    mesh.geometry.computeBoundsTree?.();
  });
}

function disposeObjectResources(object: Object3D) {
  object.traverse((node: Object3D) => {
    const mesh = node as Mesh & {
      material?: { dispose?: () => void } | Array<{ dispose?: () => void }>;
    };
    if (!mesh.isMesh) return;
    mesh.geometry?.disposeBoundsTree?.();
    mesh.geometry?.dispose?.();
    if (Array.isArray(mesh.material)) {
      for (const material of mesh.material) {
        material?.dispose?.();
      }
      return;
    }
    mesh.material?.dispose?.();
  });
}
