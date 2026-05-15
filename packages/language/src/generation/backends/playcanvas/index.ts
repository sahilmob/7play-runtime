import { isProgram3D, type Config, type ModelAsset, type Program } from "@/generated/ast";
import { generateBootstrapSource } from "@/generation/backends/playcanvas/bootstrap";
import { generateEntity } from "@/generation/backends/playcanvas/entities";
import {
  APP_BINDING,
  CAMERA_BINDING,
  MODEL_ASSET_BINDING,
  type PlayCanvasHelperId,
} from "@/generation/backends/playcanvas/shared";
import { indentBlock } from "@/generation/utils";
import { generateSounds } from "@/generation/backends/playcanvas/sounds";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { stringify } from "@/lib/helpers";

export const playcanvasBackend: GenerationBackend = {
  kind: "playcanvas",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The playcanvas backend only supports Program3D.");
    }
    const hasModels = (program.models?.items.length ?? 0) > 0;
    const helperRegistry = new Set<PlayCanvasHelperId>();
    const entitySource = generateEntity({
      entity: program.root,
      parentBinding: `${APP_BINDING}.root`,
      localBindings: new Map(),
      helperRegistry,
    });

    return [
      generateBootstrapSource({
        config: program.config,
        hasModels,
        hasSoundRuntime: helperRegistry.has("sound-runtime"),
        needsTouchRaycast: helperRegistry.has("touch-raycast"),
        needsOverlapHelpers: helperRegistry.has("overlap"),
      }),
      `void (async () => {`,
      indentBlock(
        [
          generateSceneDefaultsSource(program.config),
          generateModelAssetsSource(program.models?.items ?? []),
          generateSounds(program.sounds),
          entitySource,
        ]
          .filter(Boolean)
          .join("\n"),
      ),
      `})().catch((error) => {`,
      `  console.error(error);`,
      `});`,
    ].join("\n");
  },
};

function generateSceneDefaultsSource(_config?: Config): string {
  const isometricCamera =
    _config?.view === "isometric"
      ? `
${CAMERA_BINDING}.setLocalPosition(7, 7, 7);
${CAMERA_BINDING}.lookAt(0, 0, 0);`
      : `
${CAMERA_BINDING}.setLocalPosition(0, 1.5, 8);
${CAMERA_BINDING}.lookAt(0, 0, 0);`;
  return `
${CAMERA_BINDING} = new pc.Entity("camera");
${CAMERA_BINDING}.addComponent("camera", { clearColor: __clearColor });
${isometricCamera}
${APP_BINDING}.root.addChild(${CAMERA_BINDING});

const __light = new pc.Entity("light");
__light.addComponent("light", { type: "directional", intensity: 1.2 });
__light.setLocalEulerAngles(45, 30, 0);
${APP_BINDING}.root.addChild(__light);

${APP_BINDING}.scene.ambientLight = new pc.Color(0.35, 0.35, 0.35);
`;
}

function generateModelAssetsSource(models: readonly ModelAsset[]): string {
  const lines = [`const ${MODEL_ASSET_BINDING} = {};`];
  for (const model of models) {
    lines.push(
      `${MODEL_ASSET_BINDING}[${stringify(model.name)}] = await __loadContainerAsset(${APP_BINDING}, ${stringify(model.name)}, ${stringify(model.src)});`,
    );
  }
  return lines.join("\n");
}
