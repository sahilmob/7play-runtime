import type { LoweredEntityModel, LoweredExpression } from "@/lowered-model";
import type { StateFieldCategory } from "@/analysis/program";

import type { GeneratorNames, LocalBinding } from "./shared";
import { findEntity } from "./shared";

export function unsupportedIndirectStateTarget(
  target: LoweredExpression,
  operation: "access" | "assignment",
): never {
  throw new Error(
    `Unsupported indirect state ${operation} target during threejs generation: ${target.kind}`,
  );
}

export function getEntityFieldCategory(
  entity: LoweredEntityModel,
  entityName: string,
  stateKey: string,
  storeKind: "state" | "fsm-context" = "state",
): StateFieldCategory | undefined {
  const target = findEntity(entity, entityName);
  if (!target) {
    return undefined;
  }
  return storeKind === "fsm-context"
    ? target.fsmContextFields.find((field) => field.name === stateKey)?.category
    : target.stateFields.find((field) => field.name === stateKey)?.category;
}

export function emitRuntimeObjectWrapperExpression(
  runtimeObject:
    | Extract<LoweredExpression, { kind: "collection-runtime-object" }>
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>,
  emitExpression: (
    expression: LoweredExpression,
    entity: LoweredEntityModel,
    binding: string,
    bindingMap: Map<string, string>,
    names: GeneratorNames,
    locals: Map<string, LocalBinding>,
    selfStoreBinding: string,
  ) => string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  if (runtimeObject.kind === "named-runtime-object") {
    return `world.${runtimeObject.worldEntityName}`;
  }
  const index = emitExpression(
    runtimeObject.index,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return `world.${runtimeObject.collectionName}[${index}]`;
}

export function emitCollectionStateFallback(category: StateFieldCategory | undefined): string {
  switch (category) {
    case "string":
      return `""`;
    case "structured":
      return `({})`;
    case "boolean":
      return `false`;
    case "scalar":
      return `0`;
    default:
      return `undefined`;
  }
}

export function emitRuntimeStoreRoot(storeKind: "state" | "fsm-context"): string {
  return storeKind === "fsm-context" ? "fsm.context" : "state";
}
