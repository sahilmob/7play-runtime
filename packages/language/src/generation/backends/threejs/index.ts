import { isProgram3D, type Program } from "@/generated/ast";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { generateModelManifest, generateSoundManifest, generateAssetLoading } from "./assets";
import { generateDispatchers } from "./dispatch";
import { generateEntity } from "./entities";
import { generateRuntimeBinding, generateRuntimeImports } from "./runtime";
import { createGenerationState, createRootCtx } from "./shared";
import { analyze3DProgram } from "@/three-d/lowering/analysis";

export const threejsBackend: GenerationBackend = {
  kind: "threejs",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The threejs backend only supports Program3D.");
    }
    const generationState = createGenerationState();
    const analysis = analyze3DProgram(program);
    const features = analysis.features;

    return [
      `import { addComponent, defineComponent, Types } from "bitecs";`,
      `import { Euler, Group, Vector3 } from "three";`,
      ...generateRuntimeImports(features),
      features.models ? generateModelManifest(program) : "",
      features.sound ? generateSoundManifest(program) : "",
      generateRuntimeBinding(program.config, features),
      generateAssetLoading(program, features),
      generateEntity(program.root, createRootCtx(program.root, analysis), generationState, "root"),
      generateDispatchers(generationState),
      `__start();`,
    ]
      .filter(Boolean)
      .join("\n\n");
  },
};
