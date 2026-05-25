import type { LoweringNames } from "./shared";
import { buildLoweredEntityModel } from "./entity";
import type { LoweredProgramModel } from "./types";
import { collectProgramFeatures } from "./analysis";
import type { SemanticProgramModel } from "@/semantic-model";
import { lowerRuntimeConfig, lowerTutorials } from "./config";

export const buildLoweredProgramModel = (program: SemanticProgramModel): LoweredProgramModel => {
  const names: LoweringNames = {
    analysis: program.analysis,
    entitiesByName: program.analysis.entitiesByName,
    modelNames: new Set(program.models.keys()),
    prefabNames: new Set(program.prefabs.keys()),
    spriteNames: new Set(program.sprites.keys()),
    soundNames: new Set(program.sounds.keys()),
  };

  const root = buildLoweredEntityModel(program.root, names);
  const prefabs = new Map(
    [...program.prefabs.entries()].map(([name, entity]) => [
      name,
      buildLoweredEntityModel(entity, names),
    ]),
  );

  return {
    source: program,
    root,
    prefabs,
    models: program.models,
    sprites: program.sprites,
    sounds: program.sounds,
    tutorials: lowerTutorials(program),
    config: lowerRuntimeConfig(program, names),
    features: collectProgramFeatures(root, prefabs, program),
  };
};

export { buildLoweredEntityModel } from "./entity";

export type {
  LoweredComponent,
  LoweredComponentOption,
  LoweredCollectionModel,
  LoweredCollectionMapper,
  LoweredEntityFeatures,
  LoweredEntityModel,
  LoweredEventModel,
  LoweredExpression,
  LoweredProgramFeatures,
  LoweredProgramModel,
  LoweredRuntimeConfig,
  LoweredStateMachine,
  LoweredStateMachineLifecycleHandler,
  LoweredStateField,
  LoweredStatement,
  LoweredSystemModel,
  LoweredTutorial,
} from "./types";
