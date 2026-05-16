import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { BufferGeometry, Mesh, type Object3D } from "three";
import { observe, onAdd } from "bitecs";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";
import type { ThreeRuntime } from "./types";
import { Transform } from "./components/core";
import { ModelRef, modelRefLabels } from "./components/render";
import { getRuntimeObject3D } from "./core";
import { addRuntimeCleanup } from "./cleanup";

export function attachModelAssets(runtime: ThreeRuntime): void {
  BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  Mesh.prototype.raycast = acceleratedRaycast;

  const gltfLoader = new GLTFLoader();
  const modelAssets: Record<string, { scene: Object3D }> = {};

  const stopTransformObserver = observe(
    runtime.world as never,
    onAdd(Transform as never),
    (entity: number) => {
      const object = getRuntimeObject3D(runtime, entity);
      if (!object) {
        return;
      }
      prepareSpatialQueries(object);
    },
  );
  const stopModelRefObserver = observe(
    runtime.world as never,
    onAdd(ModelRef as never),
    (entity: number) => {
      const object = getRuntimeObject3D(runtime, entity);
      const label = modelRefLabels[entity];
      const asset = label ? modelAssets[label] : undefined;
      if (!object || !asset) {
        return;
      }
      object.clear();
      const model = asset.scene.clone();
      prepareSpatialQueries(model);
      object.add(model);
    },
  );

  runtime.assets.modelAssets = modelAssets;
  runtime.assets.loadModelAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        modelAssets[name] = (await gltfLoader.loadAsync(url)) as { scene: Object3D };
      }),
    );
  };

  addRuntimeCleanup(runtime, () => {
    stopTransformObserver();
    stopModelRefObserver();
    for (const asset of Object.values(modelAssets)) {
      disposeObjectResources(asset.scene);
    }
    for (const key of Object.keys(modelAssets)) {
      delete modelAssets[key];
    }
    runtime.assets.modelAssets = undefined;
    runtime.assets.loadModelAssets = undefined;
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
