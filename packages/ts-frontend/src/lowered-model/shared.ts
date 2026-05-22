import type { EntityInfo, ProgramAnalysis } from "@/analysis/program";

export type LoweringNames = {
  analysis: ProgramAnalysis;
  entitiesByName: ReadonlyMap<string, EntityInfo>;
  modelNames: ReadonlySet<string>;
  prefabNames: ReadonlySet<string>;
  soundNames: ReadonlySet<string>;
};
