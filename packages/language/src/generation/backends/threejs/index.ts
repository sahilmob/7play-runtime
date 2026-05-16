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
      createRootCtx(program.root, analysis),
      generationState,
      "root",
    );
    const hasTransferSystems =
      generationState.collectRules.length > 0 || generationState.depositRules.length > 0;
    const hasMotionSystems = hasQueryManagedMotionSystems(program.root, analysis);
    const hasRegrowthSystems =
      hasRegrowableSources(program.root, analysis) ||
      (program.prefabs?.items ?? []).some((prefab) => hasRegrowableSources(prefab, analysis));
    const hasScreenSpace = features.joystick || (program.tutorials?.items.length ?? 0) > 0;
    const needsQuery = generationState.progressionRules.length > 0;
    const needsCarrierState = hasTransferSystems;
    const needsCollectorState = analysis.namedEntities.some(
      (entity) => analysis.entities.get(entity)?.interactions.collector,
    );
    const needsSourceStockState = generationState.collectRules.length > 0;
    const needsSourceRegrowthState = hasRegrowthSystems;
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
      ...(needsCollectorState ? ["CollectorState"] : []),
      ...(needsSourceStockState ? ["SourceStockState"] : []),
      ...(needsSourceRegrowthState ? ["SourceRegrowthState"] : []),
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
    const bitecsImports = `import { addRuntimeComponent as addComponent${needsQuery ? ", queryRuntime as defineQuery" : ""} } from "@7play/three-runtime/runtime/bitecs";`;
    const componentStoreImports = `import { createStoreComponent } from "@7play/three-runtime/runtime/component-store";`;

    return [
      bitecsImports,
      componentStoreImports,
      `import { Euler, Group, Vector3 } from "three";`,
      ...generateRuntimeImports(features, {
        motion: hasMotionSystems,
        regrowth: hasRegrowthSystems,
        transfer: hasTransferSystems,
        screenSpace: hasScreenSpace,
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
        regrowth: hasRegrowthSystems,
        transfer: hasTransferSystems,
        screenSpace: hasScreenSpace,
      }),
      generateProgressionDeclarations(generationState),
      generateTransferDeclarations(generationState),
      generateAssetLoading(program, features),
      entitySource,
      generationState.deferredSpawnInvocations.join("\n\n"),
      generateCameraSetup(program.config),
      hasScreenSpace ? generateHudEntities(program, createRootCtx(program.root, analysis)) : "",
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

function hasRegrowableSources(
  entity: Program["root"],
  analysis: ReturnType<typeof analyze3DProgram>,
): boolean {
  const lowered = analysis.entities.get(entity);
  if (lowered?.interactions.sourceZone?.regrowDelay !== undefined) {
    return true;
  }
  return entity.children.some((child) => hasRegrowableSources(child, analysis));
}
