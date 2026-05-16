import { isProgram3D, type Program } from "@/generated/ast";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { generateModelManifest, generateSoundManifest, generateAssetLoading } from "./assets";
import { generateDispatchers } from "./dispatch";
import { generateEntity } from "./entities";
import { generateProgressionDeclarations, generateProgressionDispatcher } from "./progression";
import { generateCameraSetup, generateRuntimeBinding, generateRuntimeImports } from "./runtime";
import { createGenerationState, createRootCtx } from "./shared";
import { generateTransferDeclarations, generateTransferDispatcher } from "./transfer";
import { analyze3DProgram } from "@/three-d/lowering/analysis";
import { isQueryManagedMotionStatement } from "./systems";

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
      createRootCtx(program.root, analysis),
      generationState,
      "root",
    );
    const hasTransferSystems =
      generationState.collectRules.length > 0 || generationState.depositRules.length > 0;
    const hasMotionSystems = hasQueryManagedMotionSystems(program.root, analysis);
    const needsQuery = generationState.progressionRules.length > 0;
    const needsCarrierState = hasTransferSystems;
    const needsSourceStockState = generationState.collectRules.length > 0;
    const needsBuildProgressState =
      generationState.progressionRules.length > 0 || generationState.depositRules.length > 0;
    const needsActivationState =
      generationState.progressionRules.some((rule) =>
        rule.systems.some((system) => system.kind === "unlockOnComplete"),
      ) ||
      analysis.namedEntities.some(
        (entity) => analysis.entities.get(entity)?.interactions.activatable,
      );
    const progressionImports = [
      generationState.progressionRules.length > 0 ? "__ProgressionBuildZone" : "",
      generationState.collectRules.length > 0 ? "__CollectSource" : "",
      generationState.depositRules.length > 0 ? "__DepositBuild" : "",
    ].filter(Boolean);
    const progressionComponentImports = [
      ...progressionImports.map((name) =>
        name === "__ProgressionBuildZone"
          ? "ProgressionBuildZone as __ProgressionBuildZone"
          : name === "__CollectSource"
            ? "CollectSource as __CollectSource"
            : "DepositBuild as __DepositBuild",
      ),
      ...(needsCarrierState ? ["CarrierState"] : []),
      ...(needsSourceStockState ? ["SourceStockState"] : []),
      ...(needsBuildProgressState ? ["BuildProgressState"] : []),
      ...(needsActivationState ? ["ActivationState"] : []),
      ...(hasTransferSystems
        ? [
            generationState.collectRules.length > 0
              ? "registerCollectRule as __registerCollectRule"
              : "",
            generationState.depositRules.length > 0
              ? "registerDepositRule as __registerDepositRule"
              : "",
          ]
        : []),
    ].filter(Boolean);
    const bitecsImports = needsQuery
      ? `import { addComponent as __addComponentV4, query as __queryV4, Types } from "bitecs";`
      : `import { addComponent as __addComponentV4, Types } from "bitecs";`;
    const bitecsCompat = [
      `const addComponent = (world, component, entity) => __addComponentV4(world, entity, component);`,
      ...(needsQuery
        ? [`const defineQuery = (components) => (world) => __queryV4(world, components);`]
        : []),
    ].join("\n");

    return [
      bitecsImports,
      bitecsCompat,
      `import { Euler, Group, Vector3 } from "three";`,
      ...generateRuntimeImports(features, {
        motion: hasMotionSystems,
        transfer: hasTransferSystems,
      }),
      ...(progressionComponentImports.length > 0
        ? [
            `import { ${progressionComponentImports.join(", ")} } from "@7play/three-runtime/runtime/components/progression";`,
          ]
        : []),
      features.models ? generateModelManifest(program) : "",
      features.sound ? generateSoundManifest(program) : "",
      generateRuntimeBinding(program.config, features, {
        motion: hasMotionSystems,
        transfer: hasTransferSystems,
      }),
      generateProgressionDeclarations(generationState),
      generateTransferDeclarations(generationState),
      generateAssetLoading(program, features),
      entitySource,
      generateCameraSetup(program.config),
      generateDispatchers(generationState),
      generateProgressionDispatcher(generationState),
      generateTransferDispatcher(generationState),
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
