import type { EntityInfo } from "@/analysis/program";

export type LoweringNames = {
  entitiesByName: ReadonlyMap<string, EntityInfo>;
  modelNames: ReadonlySet<string>;
  prefabNames: ReadonlySet<string>;
  soundNames: ReadonlySet<string>;
};
