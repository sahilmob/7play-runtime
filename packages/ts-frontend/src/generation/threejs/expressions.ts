import type { LoweredEntityModel, LoweredExpression } from "@/lowered-model";

import type { GeneratorNames, LocalBinding } from "./shared";
import { findEntity, sanitizeRenderName } from "./shared";
import { resolveCanonicalStateStore } from "./state";

function unsupportedStateTarget(target: LoweredExpression): never {
  throw new Error(
    `Unsupported indirect state access target during threejs generation: ${target.kind}`,
  );
}

function getLocalBinding(
  locals: Map<string, LocalBinding>,
  name: string,
): LocalBinding | undefined {
  return locals.get(name);
}

function emitProjectedVec2(
  expression: Extract<LoweredExpression, { kind: "vector-constructor" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): { x: string; y: string; z: string } {
  const x = expression.args[0]
    ? emitExpression(
        expression.args[0],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      )
    : "0";
  const y = expression.args[1]
    ? emitExpression(
        expression.args[1],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      )
    : "0";
  return names.spatialProfile.projectVec2(x, y);
}

function getEntityStateCategory(
  entity: LoweredEntityModel,
  entityName: string,
  stateKey: string,
): "string" | "structured" | "boolean" | "scalar" | "vector" | undefined {
  const target = findEntity(entity, entityName);
  return target?.stateFields.find((field) => field.name === stateKey)?.category;
}

function emitCollectionItemEntityExpression(
  collectionName: string,
  indexExpression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const index = emitExpression(
    indexExpression,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return `world.${collectionName}[${index}].entity`;
}

function emitCollectionStateAccessor(
  collectionName: string,
  stateKey: string,
  category: "string" | "structured" | "boolean" | "scalar" | "vector" | undefined,
  indexExpression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const resolvedCategory =
    category ?? names.collectionStateFields.get(collectionName)?.get(stateKey);
  const itemEntity = emitCollectionItemEntityExpression(
    collectionName,
    indexExpression,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const storeBinding = `${sanitizeRenderName(collectionName)}_item`;
  const storeSuffix =
    resolvedCategory === "string"
      ? "_state_strings"
      : resolvedCategory === "structured"
        ? "_state_objects"
        : "_state";
  const accessor = `${storeBinding}${storeSuffix}.${stateKey}[${itemEntity}]`;
  return resolvedCategory === "string" ? `__resolveRuntimeString(world, ${accessor})` : accessor;
}

export function emitExpression(
  expression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding> = new Map(),
  selfStoreBinding = binding,
): string {
  switch (expression.kind) {
    case "string-literal":
      return JSON.stringify(expression.value);
    case "number-literal":
      return String(expression.value);
    case "boolean-literal":
      return expression.value ? "true" : "false";
    case "delta-time":
      return `__runtime.world.time.delta`;
    case "identifier": {
      const local = getLocalBinding(locals, expression.name);
      return local?.emitted ?? expression.name;
    }
    case "pointer":
      return `__runtime.world.input.pointerPosition.clone()`;
    case "pointer-axis":
      return `__runtime.world.input.pointerPosition.${expression.axis}`;
    case "resource":
      if (expression.resource === "sprite") {
        return `__spriteUrls.${expression.name}`;
      }
      return JSON.stringify(expression.name);
    case "state-access": {
      if (expression.target) {
        if (expression.target.kind === "collection-item") {
          return emitCollectionStateAccessor(
            expression.target.collectionName,
            expression.stateKey,
            expression.category,
            expression.target.index,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
        }
        const _target = emitExpression(
          expression.target,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        unsupportedStateTarget(expression.target);
      }
      const targetBinding =
        expression.entityName === entity.name
          ? binding
          : (bindingMap.get(expression.entityName) ?? expression.entityName);
      const canonicalStore = resolveCanonicalStateStore(
        entity,
        expression.entityName,
        expression.stateKey,
      );
      const storeSuffix =
        expression.category === "string"
          ? "_state_strings"
          : expression.category === "structured"
            ? "_state_objects"
            : "_state";
      const accessor = canonicalStore
        ? `${canonicalStore}[${targetBinding}]`
        : `${expression.entityName === entity.name ? selfStoreBinding : targetBinding}${storeSuffix}.${expression.stateKey}[${targetBinding}]`;
      return expression.category === "string"
        ? `__resolveRuntimeString(world, ${accessor})`
        : accessor;
    }
    case "property-access":
      if (
        expression.target.kind === "property-access" &&
        expression.target.property === "state" &&
        expression.target.target.kind === "collection-item"
      ) {
        return emitCollectionStateAccessor(
          expression.target.target.collectionName,
          expression.property,
          names.collectionStateFields
            .get(expression.target.target.collectionName)
            ?.get(expression.property),
          expression.target.target.index,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
      }
      if (
        expression.target.kind === "property-access" &&
        expression.target.property === "state" &&
        expression.target.target.kind === "identifier"
      ) {
        const local = getLocalBinding(locals, expression.target.target.name);
        if (local?.kind === "entity") {
          if (local.collectionName) {
            return emitCollectionStateAccessor(
              local.collectionName,
              expression.property,
              names.collectionStateFields.get(local.collectionName)?.get(expression.property),
              { kind: "raw", text: local.emitted },
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            );
          }
          const canonicalStore = local.entityName
            ? resolveCanonicalStateStore(entity, local.entityName, expression.property)
            : undefined;
          const category = local.entityName
            ? getEntityStateCategory(entity, local.entityName, expression.property)
            : undefined;
          const storeSuffix =
            category === "string"
              ? "_state_strings"
              : category === "structured"
                ? "_state_objects"
                : "_state";
          const accessor = canonicalStore
            ? `${canonicalStore}[${local.emitted}]`
            : `${local.storeBinding ?? local.entityName ?? local.emitted}${storeSuffix}.${expression.property}[${local.emitted}]`;
          return category === "string" ? `__resolveRuntimeString(world, ${accessor})` : accessor;
        }
      }
      if (expression.property === "state" && expression.target.kind === "collection-item") {
        return `world.${expression.target.collectionName}[${emitExpression(expression.target.index, entity, binding, bindingMap, names, locals, selfStoreBinding)}].state`;
      }
      if (
        expression.property === "state" &&
        expression.target.kind === "property-access" &&
        expression.target.property === "entity" &&
        expression.target.target.kind === "collection-item"
      ) {
        return `world.${expression.target.target.collectionName}[${emitExpression(expression.target.target.index, entity, binding, bindingMap, names, locals, selfStoreBinding)}].state`;
      }
      if (expression.property === "state") {
        unsupportedStateTarget(expression.target);
      }
      return `${emitExpression(expression.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}.${expression.property}`;
    case "unary":
      return `${expression.operator}${emitExpression(expression.operand, entity, binding, bindingMap, names, locals, selfStoreBinding)}`;
    case "binary":
      return emitBinaryExpression(
        expression,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
    case "conditional":
      return `${emitExpression(expression.condition, entity, binding, bindingMap, names, locals, selfStoreBinding)} ? ${emitExpression(expression.whenTrue, entity, binding, bindingMap, names, locals, selfStoreBinding)} : ${emitExpression(expression.whenFalse, entity, binding, bindingMap, names, locals, selfStoreBinding)}`;
    case "vector-constructor":
      if (expression.dimension === 2) {
        const projected = emitProjectedVec2(
          expression,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        return `new Vector3(${projected.x}, ${projected.y}, ${projected.z})`;
      }
      return `new Vector3(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
    case "array-literal":
      return `[${expression.items
        .map((item) =>
          emitExpression(item, entity, binding, bindingMap, names, locals, selfStoreBinding),
        )
        .join(", ")}]`;
    case "element-access":
      return `${emitExpression(expression.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}[${emitExpression(expression.index, entity, binding, bindingMap, names, locals, selfStoreBinding)}]`;
    case "collection-item":
      return `world.${expression.collectionName}[${emitExpression(expression.index, entity, binding, bindingMap, names, locals, selfStoreBinding)}].entity`;
    case "helper-call":
      if (expression.helper === "soundController") {
        return `__createSoundController(${emitExpression(expression.args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitSoundOptions(expression.args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "raycast") {
        return `__raycast(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
      }
      return `${expression.helper}(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
    case "object-literal":
      return `{ ${expression.entries
        .map(
          (entry) =>
            `${entry.key}: ${emitExpression(entry.value, entity, binding, bindingMap, names, locals, selfStoreBinding)}`,
        )
        .join(", ")} }`;
    case "raw":
      return expression.text;
  }
}

export function emitEntityExpression(
  expression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding> = new Map(),
  selfStoreBinding = binding,
): string {
  if (expression.kind === "collection-item") {
    return emitExpression(expression, entity, binding, bindingMap, names, locals, selfStoreBinding);
  }

  if (expression.kind === "identifier") {
    const local = getLocalBinding(locals, expression.name);
    if (local?.kind === "entity") {
      return local.emitted;
    }
  }

  if (expression.kind === "property-access" && expression.property === "entity") {
    return emitEntityExpression(
      expression.target,
      entity,
      binding,
      bindingMap,
      names,
      locals,
      selfStoreBinding,
    );
  }

  return emitExpression(expression, entity, binding, bindingMap, names, locals, selfStoreBinding);
}

export function emitSoundOptions(
  expression: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding = binding,
): string {
  if (!expression || expression.kind !== "object-literal") {
    return `{}`;
  }

  return `{ ${expression.entries
    .map(
      (entry) =>
        `${entry.key}: ${emitExpression(entry.value, entity, binding, bindingMap, names, locals, selfStoreBinding)}`,
    )
    .join(", ")} }`;
}

function emitBinaryExpression(
  expression: Extract<LoweredExpression, { kind: "binary" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const left = wrapBinaryOperand(
    expression.left,
    emitExpression(expression.left, entity, binding, bindingMap, names, locals, selfStoreBinding),
  );
  const right = wrapBinaryOperand(
    expression.right,
    emitExpression(expression.right, entity, binding, bindingMap, names, locals, selfStoreBinding),
  );

  if (expression.operator === "=" && expression.right.kind === "object-literal") {
    return `${left} = Object.assign({}, ${left}, ${right})`;
  }

  return `${left} ${expression.operator} ${right}`;
}

function wrapBinaryOperand(expression: LoweredExpression, emitted: string): string {
  return expression.kind === "binary" || expression.kind === "conditional"
    ? `(${emitted})`
    : emitted;
}

export function emitVectorAxisExpression(
  expression: LoweredExpression,
  axis: "x" | "y" | "z",
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding> = new Map(),
  selfStoreBinding = binding,
): string {
  if (expression.kind === "vector-constructor") {
    if (expression.dimension === 2) {
      const projected = emitProjectedVec2(
        expression,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      return projected[axis];
    }
    const axisIndex = axis === "x" ? 0 : axis === "y" ? 1 : 2;
    const axisExpression = expression.args[axisIndex];
    return axisExpression
      ? emitExpression(axisExpression, entity, binding, bindingMap, names, locals, selfStoreBinding)
      : "0";
  }

  return `${emitExpression(expression, entity, binding, bindingMap, names, locals, selfStoreBinding)}.${axis}`;
}

export function emitOverlapTarget(
  expression: LoweredExpression | undefined,
  bindingMap: Map<string, string>,
  _names: GeneratorNames,
): string | null {
  if (!expression) {
    return null;
  }

  switch (expression.kind) {
    case "identifier":
      return bindingMap.get(expression.name) ?? expression.name;
    case "resource":
      if (expression.resource === "prefab") {
        return JSON.stringify(expression.name);
      }
      return bindingMap.get(expression.name) ?? JSON.stringify(expression.name);
    case "raw":
      return expression.text;
    default:
      return null;
  }
}
