import type { Config } from "@/generated/ast";
import type { ThreeJsRuntimeFeatures } from "@/three-d/lowering/types";
import { stringify } from "@/lib/helpers";

export function generateRuntimeImports(features: ThreeJsRuntimeFeatures): string[] {
  const imports = [`import { createCoreRuntime } from "@7play/three-runtime/runtime/core";`];

  if (features.models) {
    imports.push(`import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`);
  }
  if (features.sound) {
    imports.push(`import { attachSound } from "@7play/three-runtime/runtime/sound";`);
  }
  if (features.touch) {
    imports.push(`import { attachTouch } from "@7play/three-runtime/runtime/touch";`);
  }
  if (features.drag) {
    imports.push(`import { attachDrag } from "@7play/three-runtime/runtime/drag";`);
  }
  if (features.overlap) {
    imports.push(`import { attachOverlap } from "@7play/three-runtime/runtime/overlap";`);
  }

  return imports;
}

export function generateRuntimeBinding(
  config: Config | undefined,
  features: ThreeJsRuntimeFeatures,
): string {
  const lines = [
    `const __runtime = createCoreRuntime({ background: ${stringify(config?.background ?? "black")}, view: ${stringify(config?.view ?? "default")} });`,
  ];

  if (features.models) {
    lines.push(`attachModelAssets(__runtime);`);
  }
  if (features.sound) {
    lines.push(`attachSound(__runtime);`);
  }
  if (features.touch) {
    lines.push(`attachTouch(__runtime);`);
  }
  if (features.drag) {
    lines.push(`attachDrag(__runtime);`);
  }
  if (features.overlap) {
    lines.push(`attachOverlap(__runtime);`);
  }

  const destructured = [
    `  world,`,
    `  Transform,`,
    `  RuntimeFlags,`,
    `  Updatable,`,
    ...(features.touch ? [`  Touchable,`] : []),
    ...(features.drag ? [`  Draggable,`] : []),
    `  renderer,`,
    ...(features.sound ? [`  audioListener,`] : []),
    ...(features.models ? [`  modelAssets: __modelAssets,`] : []),
    ...(features.sound ? [`  soundBuffers: __soundBuffers,`] : []),
    ...(features.drag ? [`  pointerPosition: __pointerPosition,`] : []),
    `  updateHandlers: __updateHandlers,`,
    ...(features.touch ? [`  touchHandlers: __touchHandlers,`] : []),
    ...(features.drag
      ? [
          `  dragStartHandlers: __dragStartHandlers,`,
          `  dragMoveHandlers: __dragMoveHandlers,`,
          `  dragEndHandlers: __dragEndHandlers,`,
        ]
      : []),
    `  createRuntimeEntity: __createRuntimeEntity,`,
    `  destroyEntity: __destroyEntity,`,
    `  object3D: __object3D,`,
    ...(features.overlap ? [`  entitiesOverlap: __entitiesOverlap,`] : []),
    ...(features.sound ? [`  createSoundController: __createSoundController,`] : []),
    ...(features.models ? [`  loadModelAssets: __loadModelAssets,`] : []),
    ...(features.sound ? [`  loadSoundAssets: __loadSoundAssets,`] : []),
    `  start: __start,`,
  ];

  lines.push(`const {`);
  lines.push(...destructured);
  lines.push(`} = __runtime;`);

  return lines.join("\n");
}
