import type { EntityInfo, ProgramAnalysis } from "@/analysis/program";

export type LoweringNames = {
  analysis: ProgramAnalysis;
  entitiesByName: ReadonlyMap<string, EntityInfo>;
  localBindings?: ReadonlySet<string>;
  modelNames: ReadonlySet<string>;
  prefabNames: ReadonlySet<string>;
  spriteNames: ReadonlySet<string>;
  soundNames: ReadonlySet<string>;
};

export function extendLoweringNames(
  names: LoweringNames,
  bindings: Iterable<string>,
): LoweringNames {
  return {
    ...names,
    localBindings: new Set([...(names.localBindings ?? []), ...bindings]),
  };
}
