import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { BufferGeometry, Mesh, type Object3D } from "three";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";
import type { ThreeRuntime } from "./types";

export function attachModelAssets(runtime: ThreeRuntime): void {
  BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  Mesh.prototype.raycast = acceleratedRaycast;

  const gltfLoader = new GLTFLoader();
  const modelAssets: Record<string, { scene: Object3D }> = {};

  const previousCreateRuntimeEntity = runtime.createRuntimeEntity.bind(runtime);
  runtime.createRuntimeEntity = (object: Object3D, parentEntity?: number) => {
    prepareSpatialQueries(object);
    return previousCreateRuntimeEntity(object, parentEntity);
  };

  runtime.modelAssets = modelAssets;
  runtime.loadModelAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        modelAssets[name] = (await gltfLoader.loadAsync(url)) as { scene: Object3D };
      }),
    );
  };
}

function prepareSpatialQueries(object: Object3D) {
  object.traverse((node: Object3D) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    mesh.geometry.computeBoundsTree?.();
  });
}
