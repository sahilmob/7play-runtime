import type { LoweredProgramModel } from "@/lowered-model";
import {
  buildModelManifest,
  buildSoundManifest,
  buildSpriteManifest,
  generateLayoutHelpers,
} from "./assets";
import { buildEntity } from "./entities";
import { generateHudEntities } from "./hud";
import { generateCameraSetup, generateRuntimeBinding, generateRuntimeImports } from "./runtime";
import { ensureRenderTemplateDeclaration } from "./render-templates";
import { emitStatements } from "./statements";
import {
  collectCollectionComponentFields,
  collectCollectionFsmContextFields,
  collectCollectionStateFields,
  collectEntityBindings,
  type GeneratorNames,
  type GeneratorState,
  hasOverlayEntities,
  hasStructuredState,
  hasStringState,
  indent,
  resolveGeneratorSpatialProfile,
} from "./shared";

export const generateThreeJsProgram = (program: LoweredProgramModel): string => {
  const bindingMap = new Map<string, string>();
  collectEntityBindings(program.root, bindingMap);
  const collectionComponentFields = new Map();
  const collectionStateFields = new Map();
  const collectionFsmContextFields = new Map();
  collectCollectionComponentFields(program.root, collectionComponentFields);
  collectCollectionStateFields(program.root, collectionStateFields);
  collectCollectionFsmContextFields(program.root, collectionFsmContextFields);

  const names: GeneratorNames = {
    collectionComponentFields,
    collectionStateFields,
    collectionFsmContextFields,
    prefabEntities: program.prefabs,
    modelNames: new Set(program.models.keys()),
    spatialProfile: resolveGeneratorSpatialProfile(program),
    spriteNames: new Set(program.sprites.keys()),
    soundNames: new Set(program.sounds.keys()),
  };
  const state: GeneratorState = {
    nextSyntheticBindingId: 0,
    nextRenderStatementId: 0,
    program,
    renderTemplateDeclarations: [],
    renderTemplateKeys: new Set(),
  };

  for (const [name, prefab] of program.prefabs) {
    ensureRenderTemplateDeclaration(
      { kind: "prefab", name, entity: prefab },
      state,
      emitStatements,
    );
  }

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
      overlay: hasOverlayEntities(program),
      stringState: hasStringState(program.root),
    }),
  ].filter(Boolean);

  const rootBody = buildEntity(
    program.root,
    undefined,
    undefined,
    bindingMap,
    names,
    state,
    emitStatements,
  );
  const lines = [
    ...imports,
    "",
    buildModelManifest(program),
    buildSpriteManifest(program),
    buildSoundManifest(program),
    generateRuntimeBinding(program, { overlay: hasOverlayEntities(program) }),
    generateLayoutHelpers(names.spatialProfile),
    state.renderTemplateDeclarations.join("\n\n"),
    program.features.model || program.features.animation
      ? `await __loadModelAssets(__modelUrls);`
      : "",
    program.features.sound ? `await __loadSoundAssets(__soundUrls);` : "",
    `const __pendingSetups = [];`,
    rootBody,
    `for (const __setup of __pendingSetups) {\n${indent(`__setup();`)}\n}`,
    generateCameraSetup(program),
    hasOverlayEntities(program) ? generateHudEntities(program, bindingMap) : "",
    `__start();`,
  ].filter(Boolean);

  return lines.join("\n\n");
};
