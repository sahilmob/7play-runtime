import { isProgram3D, type Program } from "@/generated/ast";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { generateModelManifest, generateSoundManifest, generateAssetLoading } from "./assets";
import { generateDispatchers } from "./dispatch";
import { generateEntity } from "./entities";
import { generateCameraSetup, generateRuntimeBinding, generateRuntimeImports } from "./runtime";
import { createGenerationState, createRootCtx } from "./shared";
import { analyze3DProgram } from "@/three-d/lowering/analysis";
import { isQueryManagedMotionStatement } from "./systems";
import { generateHudEntities } from "./hud";

export const threejsBackend: GenerationBackend = {
  kind: "threejs",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The threejs backend only supports Program3D.");
    }
    const generationState = createGenerationState();
    const analysis = analyze3DProgram(program);
    const features = analysis.features;
    const entitySource = generateEntity(
      program.root,
      {
        ...createRootCtx(program.root, analysis),
        generationState,
      },
      generationState,
      "root",
    );
    const hasMotionSystems = hasQueryManagedMotionSystems(program.root, analysis);
    const hasScreenSpace = features.joystick || (program.tutorials?.items.length ?? 0) > 0;
    const bitecsImports = `import { addRuntimeComponent as addComponent } from "@7play/three-runtime/runtime/bitecs";`;
    const componentStoreImports = `import { createStoreComponent } from "@7play/three-runtime/runtime/component-store";`;

    return [
      bitecsImports,
      componentStoreImports,
      `import { Euler, Group, Vector3 } from "three";`,
      ...generateRuntimeImports(features, {
        motion: hasMotionSystems,
        screenSpace: hasScreenSpace,
      }),
      features.models ? generateModelManifest(program) : "",
      features.sound ? generateSoundManifest(program) : "",
      generateRuntimeBinding(program.config, features, {
        motion: hasMotionSystems,
        screenSpace: hasScreenSpace,
      }),
      generateAssetLoading(program, features),
      generationState.renderTemplateDeclarations.join("\n\n"),
      entitySource,
      generateCameraSetup(program.config),
      hasScreenSpace ? generateHudEntities(program, createRootCtx(program.root, analysis)) : "",
      generateDispatchers(generationState),
      `__start();`,
    ]
      .filter(Boolean)
      .join("\n\n");
  },
};

function hasQueryManagedMotionSystems(
  entity: Program["root"],
  analysis: ReturnType<typeof analyze3DProgram>,
): boolean {
  const lowered = analysis.entities.get(entity);
  if (
    lowered &&
    [...lowered.executionSystems, ...lowered.declarationSystems].some(isQueryManagedMotionStatement)
  ) {
    return true;
  }
  return entity.children.some((child) => hasQueryManagedMotionSystems(child, analysis));
}
