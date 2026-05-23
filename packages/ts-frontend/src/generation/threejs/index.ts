import type { LoweredProgramModel } from "@/lowered-model";
import { buildModelManifest, buildSoundManifest, generateLayoutHelpers } from "./assets";
import { buildEntity } from "./entities";
import { generateHudEntities } from "./hud";
import { generateCameraSetup, generateRuntimeBinding, generateRuntimeImports } from "./runtime";
import { emitStatements } from "./statements";
import {
  collectCollectionStateFields,
  collectEntityBindings,
  type GeneratorNames,
  type GeneratorState,
  hasScreenSpace,
  hasStructuredState,
  hasStringState,
} from "./shared";

export const generateThreeJsProgram = (program: LoweredProgramModel): string => {
  const bindingMap = new Map<string, string>();
  collectEntityBindings(program.root, bindingMap);
  const collectionStateFields = new Map();
  collectCollectionStateFields(program.root, collectionStateFields);

  const names: GeneratorNames = {
    collectionStateFields,
    modelNames: new Set(program.models.keys()),
    soundNames: new Set(program.sounds.keys()),
  };
  const state: GeneratorState = {
    nextRenderStatementId: 0,
    program,
    renderTemplateDeclarations: [],
    renderTemplateKeys: new Set(),
  };

  const imports = [
    `import { addRuntimeComponent as addComponent } from "@7play/three-runtime/runtime/bitecs";`,
    `import { ${[
      "createStoreComponent",
      hasStructuredState(program.root) ? "createObjectStoreComponent" : "",
    ]
      .filter(Boolean)
      .join(", ")} } from "@7play/three-runtime/runtime/component-store";`,
    `import { Euler, Group, Vector3 } from "three";`,
    ...generateRuntimeImports(program, {
      screenSpace: hasScreenSpace(program),
      stringState: hasStringState(program.root),
    }),
  ].filter(Boolean);

  const rootBody = buildEntity(program.root, undefined, bindingMap, names, state, emitStatements);
  const lines = [
    ...imports,
    "",
    buildModelManifest(program),
    buildSoundManifest(program),
    generateRuntimeBinding(program, { screenSpace: hasScreenSpace(program) }),
    generateLayoutHelpers(),
    state.renderTemplateDeclarations.join("\n\n"),
    program.features.model || program.features.animation
      ? `await __loadModelAssets(__modelUrls);`
      : "",
    program.features.sound ? `await __loadSoundAssets(__soundUrls);` : "",
    rootBody,
    generateCameraSetup(program),
    hasScreenSpace(program) ? generateHudEntities(program, bindingMap) : "",
    `__start();`,
  ].filter(Boolean);

  return lines.join("\n\n");
};
