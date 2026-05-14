import { isProgram3D, type Program } from "@/generated/ast";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { generateModelManifest, generateSoundManifest, generateAssetLoading } from "./assets";
import { generateDispatchers } from "./dispatch";
import { generateEntity } from "./entities";
import { generateRuntimeBinding } from "./runtime";
import { createGenerationState, createRootCtx } from "./shared";

export const threejsBackend: GenerationBackend = {
  kind: "threejs",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The threejs backend only supports Program3D.");
    }
    const generationState = createGenerationState();

    return [
      `import { addComponent, defineComponent, Types } from "bitecs";`,
      `import { Euler, Group, Vector3 } from "three";`,
      `import { createThreeRuntime } from "@7play/three-runtime/runtime";`,
      generateModelManifest(program),
      generateSoundManifest(program),
      generateRuntimeBinding(program.config),
      generateAssetLoading(program),
      generateEntity(program.root, createRootCtx(program.root), generationState, "root"),
      generateDispatchers(generationState),
      `__start();`,
    ]
      .filter(Boolean)
      .join("\n\n");
  },
};
