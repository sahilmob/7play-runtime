import type { LoweredEntityModel, LoweredExpression } from "@/lowered-model";

import type { GeneratorNames, LocalBinding } from "./shared";
import { findEntity } from "./shared";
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

function emitRuntimeObjectEntityExpression(
  runtimeObject:
    | Extract<LoweredExpression, { kind: "collection-runtime-object" }>
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const item = emitRuntimeObjectWrapperExpression(
    runtimeObject,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return `__resolveRuntimeObjectEntity(${item})`;
}

function emitRuntimeObjectWrapperExpression(
  runtimeObject:
    | Extract<LoweredExpression, { kind: "collection-runtime-object" }>
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>,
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

function emitCollectionStateFallback(
  category: "string" | "structured" | "boolean" | "scalar" | "vector" | undefined,
): string {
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

function emitRuntimeObjectStateAccessor(
  runtimeObject:
    | Extract<LoweredExpression, { kind: "collection-runtime-object" }>
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>,
  stateKey: string,
  category: "string" | "structured" | "boolean" | "scalar" | "vector" | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const resolvedCategory =
    category ??
    (runtimeObject.kind === "collection-runtime-object"
      ? names.collectionStateFields.get(runtimeObject.collectionName)?.get(stateKey)
      : undefined);
  const item = emitRuntimeObjectWrapperExpression(
    runtimeObject,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return `__readRuntimeObjectState(${item}, ${JSON.stringify(stateKey)}, ${emitCollectionStateFallback(resolvedCategory)})`;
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
        if (
          expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object"
        ) {
          return emitRuntimeObjectStateAccessor(
            expression.target,
            expression.stateKey,
            expression.category,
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
          if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
            const localCategory =
              expression.category ??
              ("collectionName" in local
                ? names.collectionStateFields.get(local.collectionName)?.get(expression.stateKey)
                : local.entityName
                  ? getEntityStateCategory(entity, local.entityName, expression.stateKey)
                  : undefined);
            return `__readRuntimeObjectState(${local.emitted}, ${JSON.stringify(expression.stateKey)}, ${emitCollectionStateFallback(localCategory)})`;
          }
          if (local?.kind === "entityRef") {
            const canonicalStore = local.entityName
              ? resolveCanonicalStateStore(entity, local.entityName, expression.stateKey)
              : undefined;
            const category =
              expression.category ??
              (local.entityName
                ? getEntityStateCategory(entity, local.entityName, expression.stateKey)
                : undefined);
            const storeSuffix =
              category === "string"
                ? "_state_strings"
                : category === "structured"
                  ? "_state_objects"
                  : "_state";
            const accessor = canonicalStore
              ? `${canonicalStore}[${local.emitted}]`
              : `${local.storeBinding ?? local.entityName ?? local.emitted}${storeSuffix}.${expression.stateKey}[${local.emitted}]`;
            return category === "string" ? `__resolveRuntimeString(world, ${accessor})` : accessor;
          }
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
        (expression.target.target.kind === "collection-runtime-object" ||
          expression.target.target.kind === "named-runtime-object")
      ) {
        return emitRuntimeObjectStateAccessor(
          expression.target.target,
          expression.property,
          expression.target.target.kind === "collection-runtime-object"
            ? names.collectionStateFields
                .get(expression.target.target.collectionName)
                ?.get(expression.property)
            : undefined,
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
        if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
          const localCategory =
            local.kind === "collectionRuntimeObject"
              ? names.collectionStateFields.get(local.collectionName)?.get(expression.property)
              : local.entityName
                ? getEntityStateCategory(entity, local.entityName, expression.property)
                : undefined;
          return `__readRuntimeObjectState(${local.emitted}, ${JSON.stringify(expression.property)}, ${emitCollectionStateFallback(localCategory)})`;
        }
        if (local?.kind === "entityRef") {
          if (local.collectionName) {
            return `__readRuntimeObjectState(${local.emitted}, ${JSON.stringify(expression.property)}, ${emitCollectionStateFallback(names.collectionStateFields.get(local.collectionName)?.get(expression.property))})`;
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
      if (
        expression.property === "state" &&
        (expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object")
      ) {
        return `(${emitRuntimeObjectWrapperExpression(expression.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}?.state ?? {})`;
      }
      if (
        expression.property === "state" &&
        expression.target.kind === "property-access" &&
        expression.target.property === "entity" &&
        (expression.target.target.kind === "collection-runtime-object" ||
          expression.target.target.kind === "named-runtime-object")
      ) {
        return `(${emitRuntimeObjectWrapperExpression(expression.target.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}?.state ?? {})`;
      }
      if (
        expression.property === "entity" &&
        (expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object")
      ) {
        return emitRuntimeObjectEntityExpression(
          expression.target,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
      }
      if (expression.target.kind === "identifier") {
        const local = getLocalBinding(locals, expression.target.name);
        if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
          if (expression.property === "entity") {
            return `__resolveRuntimeObjectEntity(${local.emitted})`;
          }
          if (expression.property === "state") {
            return `(${local.emitted}?.state ?? {})`;
          }
        }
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
    case "collection-runtime-object":
    case "named-runtime-object":
      return emitRuntimeObjectWrapperExpression(
        expression,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
    case "helper-call":
      if (expression.helper === "none") {
        return `null`;
      }
      if (expression.helper === "some") {
        return expression.args[0]
          ? emitExpression(
              expression.args[0],
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            )
          : `null`;
      }
      if (expression.helper === "soundController") {
        return `__createSoundController(${emitExpression(expression.args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitSoundOptions(expression.args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "raycast") {
        return `__raycast(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
      }
      if (expression.helper === "pathPosition") {
        return `__pathPosition(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "pathHeading") {
        return `__pathHeading(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "pathSegment") {
        return `__pathSegment(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "pathActive") {
        return `__pathActive(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "pathComplete") {
        return `__pathComplete(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "sendState") {
        return `__sendState(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "matchesState") {
        return `__matchesState(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "isOverlapping") {
        return `__isOverlapping(${emitEntityExpression({ kind: "identifier", name: "self" }, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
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
  if (
    expression.kind === "collection-runtime-object" ||
    expression.kind === "named-runtime-object"
  ) {
    return emitRuntimeObjectEntityExpression(
      expression,
      entity,
      binding,
      bindingMap,
      names,
      locals,
      selfStoreBinding,
    );
  }

  if (expression.kind === "identifier") {
    if (expression.name === "self" || expression.name === entity.name) {
      return binding;
    }
    const local = getLocalBinding(locals, expression.name);
    if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
      return `__resolveRuntimeObjectEntity(${local.emitted})`;
    }
    if (local?.kind === "entityRef") {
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
