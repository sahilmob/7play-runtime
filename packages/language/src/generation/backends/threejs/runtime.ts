import type { Config } from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export function generateRuntimeBinding(config?: Config): string {
  return [
    `const __runtime = createThreeRuntime({ background: ${stringify(config?.background ?? "black")} });`,
    `const {`,
    `  world,`,
    `  Transform,`,
    `  RuntimeFlags,`,
    `  Updatable,`,
    `  Touchable,`,
    `  renderer,`,
    `  audioListener,`,
    `  modelAssets: __modelAssets,`,
    `  soundBuffers: __soundBuffers,`,
    `  updateHandlers: __updateHandlers,`,
    `  touchHandlers: __touchHandlers,`,
    `  createRuntimeEntity: __createRuntimeEntity,`,
    `  destroyEntity: __destroyEntity,`,
    `  object3D: __object3D,`,
    `  entitiesOverlap: __entitiesOverlap,`,
    `  createSoundController: __createSoundController,`,
    `  loadModelAssets: __loadModelAssets,`,
    `  loadSoundAssets: __loadSoundAssets,`,
    `  start: __start,`,
    `} = __runtime;`,
  ].join("\n");
}
