import type { LoweredEntityModel, LoweredExpression } from "@/lowered-model";
import type { StateFieldCategory } from "@/analysis/program";

import type { GeneratorNames, LocalBinding } from "./shared";
import { findEntity } from "./shared";
import { resolveCanonicalStateStore } from "./state";
import { sanitizeRenderName } from "./shared";

function getWrapperBinding(binding: string): string {
  return `__${sanitizeRenderName(binding)}Ref`;
}

function getPrefabTemplateRootBinding(prefabName: string): string {
  const functionName = `__renderTemplate_prefab_${sanitizeRenderName(prefabName)}`;
  return `__${sanitizeRenderName(functionName)}Root`;
}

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
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>
    | Extract<LoweredExpression, { kind: "parent-runtime-object" }>,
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
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>
    | Extract<LoweredExpression, { kind: "parent-runtime-object" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  if (runtimeObject.kind === "parent-runtime-object") {
    return `${getWrapperBinding(binding)}.parent`;
  }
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

function emitRuntimeStoreRoot(storeKind: "state" | "fsm-context"): string {
  return storeKind === "fsm-context" ? "fsm.context" : "state";
}

function emitCollectionComponentFallback(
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

function emitSpawnStoreAssignment(
  storeBinding: string,
  targetBinding: string,
  storeKind: "state" | "fsm-context",
  stateKey: string,
  category: StateFieldCategory | undefined,
  value: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const storePrefix = storeKind === "fsm-context" ? "_fsm_context_state" : "_state";
  const storeSuffix =
    category === "string"
      ? `${storePrefix}_strings`
      : category === "structured"
        ? `${storePrefix}_objects`
        : storePrefix;
  const targetAccessor = `${storeBinding}${storeSuffix}.${stateKey}[${targetBinding}]`;
  const assignedValue = emitExpression(
    value,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );

  if (category === "string") {
    return `${targetAccessor} = __internRuntimeString(world, ${assignedValue});`;
  }
  if (category === "structured" && value.kind === "object-literal") {
    return `${targetAccessor} = Object.assign({}, ${targetAccessor}, ${assignedValue});`;
  }
  return `${targetAccessor} = ${assignedValue};`;
}

function emitSpawnOverrideInitBody(
  overrides: LoweredExpression,
  prefabName: string,
  prefabEntity: LoweredEntityModel,
  targetBinding: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  if (overrides.kind !== "object-literal") {
    return "";
  }

  const lines: string[] = [];
  const storeBinding = getPrefabTemplateRootBinding(prefabName);

  for (const entry of overrides.entries) {
    if (entry.key === "state" && entry.value.kind === "object-literal") {
      for (const field of entry.value.entries) {
        lines.push(
          emitSpawnStoreAssignment(
            storeBinding,
            targetBinding,
            "state",
            field.key,
            prefabEntity.stateFields.find((item) => item.name === field.key)?.category,
            field.value,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          ),
        );
      }
      continue;
    }

    if (entry.key === "fsm" && entry.value.kind === "object-literal") {
      const contextEntry = entry.value.entries.find((item) => item.key === "context");
      if (contextEntry?.value.kind === "object-literal") {
        for (const field of contextEntry.value.entries) {
          lines.push(
            emitSpawnStoreAssignment(
              storeBinding,
              targetBinding,
              "fsm-context",
              field.key,
              prefabEntity.fsmContextFields.find((item) => item.name === field.key)?.category,
              field.value,
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            ),
          );
        }
      }
      continue;
    }

    if (entry.key === "pos" && entry.value.kind === "object-literal") {
      const posValue = entry.value.entries.find((item) => item.key === "pos")?.value;
      if (posValue) {
        lines.push(`addComponent(world, Position, ${targetBinding});`);
        lines.push(
          `Position.x[${targetBinding}] = ${emitVectorAxisExpression(
            posValue,
            "x",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
        lines.push(
          `Position.y[${targetBinding}] = ${emitVectorAxisExpression(
            posValue,
            "y",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
        lines.push(
          `Position.z[${targetBinding}] = ${emitVectorAxisExpression(
            posValue,
            "z",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
      }
      continue;
    }

    if (entry.key === "follow" && entry.value.kind === "object-literal") {
      const targetValue = entry.value.entries.find((item) => item.key === "target")?.value;
      if (targetValue) {
        lines.push(`addComponent(world, Follow, ${targetBinding});`);
        lines.push(
          `Follow.target[${targetBinding}] = ${emitEntityExpression(
            targetValue,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
      }
      continue;
    }

    if (entry.key === "text" && entry.value.kind === "object-literal") {
      const valueOption = entry.value.entries.find((item) => item.key === "value")?.value;
      const colorOption = entry.value.entries.find((item) => item.key === "color")?.value;
      const fontSizeOption = entry.value.entries.find((item) => item.key === "fontSize")?.value;
      const alignOption = entry.value.entries.find((item) => item.key === "align")?.value;
      if (valueOption) {
        lines.push(`addComponent(world, Text, ${targetBinding});`);
        lines.push(
          `Text.text[${targetBinding}] = __internRuntimeString(world, ${emitExpression(
            valueOption,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )});`,
        );
        if (colorOption) {
          lines.push(
            `Text.color[${targetBinding}] = __internRuntimeString(world, ${emitExpression(
              colorOption,
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            )});`,
          );
        }
        if (fontSizeOption) {
          lines.push(
            `Text.fontSize[${targetBinding}] = ${emitExpression(
              fontSizeOption,
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            )};`,
          );
        }
        if (alignOption) {
          const emittedAlign = emitExpression(
            alignOption,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
          lines.push(
            `Text.align[${targetBinding}] = ((${emittedAlign}) === "center" ? 1 : ((${emittedAlign}) === "right" ? 2 : 0));`,
          );
        }
      }
      continue;
    }

    if (entry.key === "pathFollow" && entry.value.kind === "object-literal") {
      const pointsValue = entry.value.entries.find((item) => item.key === "points")?.value;
      const speedValue = entry.value.entries.find((item) => item.key === "speed")?.value;
      const loopValue = entry.value.entries.find((item) => item.key === "loop")?.value;
      const orientValue = entry.value.entries.find((item) => item.key === "orient")?.value;
      const offsetValue = entry.value.entries.find((item) => item.key === "offset")?.value;
      if (pointsValue) {
        lines.push(`addComponent(world, PathFollow, ${targetBinding});`);
        lines.push(
          `PathFollow.pathId[${targetBinding}] = __registerRuntimePath(${emitExpression(
            pointsValue,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )});`,
        );
      }
      if (speedValue) {
        lines.push(
          `PathFollow.speed[${targetBinding}] = ${emitExpression(
            speedValue,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
      }
      if (loopValue) {
        lines.push(
          `PathFollow.loop[${targetBinding}] = ${emitExpression(
            loopValue,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )} ? 1 : 0;`,
        );
      }
      if (orientValue) {
        const emittedOrient = emitExpression(
          orientValue,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        lines.push(
          `PathFollow.orient[${targetBinding}] = ((${emittedOrient}) === "tangent" ? 1 : 0);`,
        );
      }
      if (offsetValue) {
        lines.push(
          `PathFollow.offsetX[${targetBinding}] = ${emitVectorAxisExpression(
            offsetValue,
            "x",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
        lines.push(
          `PathFollow.offsetY[${targetBinding}] = ${emitVectorAxisExpression(
            offsetValue,
            "y",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
        lines.push(
          `PathFollow.offsetZ[${targetBinding}] = ${emitVectorAxisExpression(
            offsetValue,
            "z",
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )};`,
        );
      }
      continue;
    }
  }

  return lines.join("\n");
}

function emitRuntimeObjectStoreAccessor(
  runtimeObject:
    | Extract<LoweredExpression, { kind: "collection-runtime-object" }>
    | Extract<LoweredExpression, { kind: "named-runtime-object" }>
    | Extract<LoweredExpression, { kind: "parent-runtime-object" }>,
  storeKind: "state" | "fsm-context",
  stateKey: string,
  category: StateFieldCategory | undefined,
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
      ? storeKind === "fsm-context"
        ? names.collectionFsmContextFields.get(runtimeObject.collectionName)?.get(stateKey)
        : names.collectionStateFields.get(runtimeObject.collectionName)?.get(stateKey)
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
  return `__readRuntimeObjectStore(${item}, ${JSON.stringify(emitRuntimeStoreRoot(storeKind))}, ${JSON.stringify(stateKey)}, ${emitCollectionStateFallback(resolvedCategory)})`;
}

function emitQueryPredicate(
  predicate: Extract<LoweredExpression, { kind: "pipe-filter" }>,
  target: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const predicateLocals = new Map(locals);
  const emitted = predicate.paramName;

  if (target?.kind === "named-runtime-object") {
    if (
      names.collectionStateFields.has(target.worldEntityName) ||
      (!!target.itemEntityName && target.itemEntityName !== target.worldEntityName)
    ) {
      predicateLocals.set(predicate.paramName, {
        kind: "collectionRuntimeObject",
        emitted,
        collectionName: target.worldEntityName,
        entityName: target.itemEntityName,
      });
    } else {
      predicateLocals.set(predicate.paramName, {
        kind: "namedRuntimeObject",
        emitted,
        worldEntityName: target.worldEntityName,
        entityName: target.itemEntityName,
      });
    }
  } else if (target?.kind === "collection-runtime-object") {
    predicateLocals.set(predicate.paramName, {
      kind: "collectionRuntimeObject",
      emitted,
      collectionName: target.collectionName,
      entityName: target.itemEntityName,
    });
  } else {
    predicateLocals.set(predicate.paramName, {
      kind: "value",
      emitted,
    });
  }

  return emitExpression(
    predicate.predicate,
    entity,
    binding,
    bindingMap,
    names,
    predicateLocals,
    selfStoreBinding,
  );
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
      if (local) {
        return local.emitted;
      }
      if (expression.name === "self" || expression.name === entity.name) {
        return binding;
      }
      return expression.name;
    }
    case "resource":
      if (expression.resource === "sprite") {
        return `__spriteUrls.${expression.name}`;
      }
      return JSON.stringify(expression.name);
    case "state-access": {
      if (expression.target) {
        if (
          expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object" ||
          expression.target.kind === "parent-runtime-object"
        ) {
          return emitRuntimeObjectStoreAccessor(
            expression.target,
            expression.storeKind,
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
          ((expression.storeKind === "state" && expression.target.property === "state") ||
            (expression.storeKind === "fsm-context" &&
              expression.target.property === "context" &&
              expression.target.target.kind === "property-access" &&
              expression.target.target.property === "fsm")) &&
          ((expression.storeKind === "state" && expression.target.target.kind === "identifier") ||
            (expression.storeKind === "fsm-context" &&
              expression.target.target.kind === "property-access" &&
              expression.target.target.target.kind === "identifier"))
        ) {
          const localName =
            expression.storeKind === "state" && expression.target.target.kind === "identifier"
              ? expression.target.target.name
              : expression.storeKind === "fsm-context" &&
                  expression.target.target.kind === "property-access" &&
                  expression.target.target.target.kind === "identifier"
                ? expression.target.target.target.name
                : undefined;
          const local = localName ? getLocalBinding(locals, localName) : undefined;
          if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
            const localCategory =
              expression.category ??
              ("collectionName" in local
                ? expression.storeKind === "fsm-context"
                  ? names.collectionFsmContextFields
                      .get(local.collectionName)
                      ?.get(expression.stateKey)
                  : names.collectionStateFields.get(local.collectionName)?.get(expression.stateKey)
                : local.entityName
                  ? expression.storeKind === "fsm-context"
                    ? findEntity(entity, local.entityName)?.fsmContextFields.find(
                        (field) => field.name === expression.stateKey,
                      )?.category
                    : getEntityStateCategory(entity, local.entityName, expression.stateKey)
                  : undefined);
            return `__readRuntimeObjectStore(${local.emitted}, ${JSON.stringify(emitRuntimeStoreRoot(expression.storeKind))}, ${JSON.stringify(expression.stateKey)}, ${emitCollectionStateFallback(localCategory)})`;
          }
          if (local?.kind === "entityRef") {
            const canonicalStore =
              expression.storeKind === "state" && local.entityName
                ? resolveCanonicalStateStore(entity, local.entityName, expression.stateKey)
                : undefined;
            const category =
              expression.category ??
              (local.entityName
                ? expression.storeKind === "fsm-context"
                  ? findEntity(entity, local.entityName)?.fsmContextFields.find(
                      (field) => field.name === expression.stateKey,
                    )?.category
                  : getEntityStateCategory(entity, local.entityName, expression.stateKey)
                : undefined);
            const storePrefix =
              expression.storeKind === "fsm-context" ? "_fsm_context_state" : "_state";
            const storeSuffix =
              category === "string"
                ? `${storePrefix}_strings`
                : category === "structured"
                  ? `${storePrefix}_objects`
                  : storePrefix;
            const accessor = canonicalStore
              ? `${canonicalStore}[${local.emitted}]`
              : `${local.storeBinding ?? local.entityName ?? local.emitted}${storeSuffix}.${expression.stateKey}[${local.emitted}]`;
            return category === "string" ? `__resolveRuntimeString(world, ${accessor})` : accessor;
          }
        }
        if (expression.target.kind === "element-access") {
          const runtimeObject = emitExpression(
            expression.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
          return `__readRuntimeObjectStore(${runtimeObject}, ${JSON.stringify(emitRuntimeStoreRoot(expression.storeKind))}, ${JSON.stringify(expression.stateKey)}, ${emitCollectionStateFallback(expression.category)})`;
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
      const storePrefix = expression.storeKind === "fsm-context" ? "_fsm_context_state" : "_state";
      const storeSuffix =
        expression.category === "string"
          ? `${storePrefix}_strings`
          : expression.category === "structured"
            ? `${storePrefix}_objects`
            : storePrefix;
      const accessor = canonicalStore
        ? `${canonicalStore}[${targetBinding}]`
        : `${expression.entityName === entity.name ? selfStoreBinding : targetBinding}${storeSuffix}.${expression.stateKey}[${targetBinding}]`;
      return expression.category === "string"
        ? `__resolveRuntimeString(world, ${accessor})`
        : accessor;
    }
    case "component-access": {
      if (expression.target) {
        if (
          expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object" ||
          expression.target.kind === "parent-runtime-object"
        ) {
          const item = emitRuntimeObjectWrapperExpression(
            expression.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
          return `__readRuntimeObjectComponent(${item}, ${JSON.stringify(expression.componentName)}, ${JSON.stringify(expression.fieldKey)}, ${emitCollectionComponentFallback(expression.category)})`;
        }
        unsupportedStateTarget(expression.target);
      }
      const targetEntity =
        expression.entityName === entity.name ? entity : findEntity(entity, expression.entityName);
      const component = targetEntity?.dataComponents.find(
        (candidate) => candidate.name === expression.componentName,
      );
      const field = component?.fields.find((candidate) => candidate.name === expression.fieldKey);
      const targetBinding =
        expression.entityName === entity.name
          ? binding
          : (bindingMap.get(expression.entityName) ?? expression.entityName);
      const storeBinding =
        expression.entityName === entity.name
          ? selfStoreBinding
          : (bindingMap.get(expression.entityName) ?? expression.entityName);
      const storePrefix = `${storeBinding}_component_${expression.componentName.replace(/[^a-zA-Z0-9_]/g, "_")}`;
      if (field?.category === "string") {
        return `__resolveRuntimeString(world, ${storePrefix}_strings.${expression.fieldKey}[${targetBinding}])`;
      }
      if (field?.category === "structured") {
        return `${storePrefix}_objects.${expression.fieldKey}[${targetBinding}]`;
      }
      return `${storePrefix}.${expression.fieldKey}[${targetBinding}]`;
    }
    case "property-access":
      if (
        expression.target.kind === "property-access" &&
        expression.target.property === "state" &&
        (expression.target.target.kind === "collection-runtime-object" ||
          expression.target.target.kind === "named-runtime-object")
      ) {
        return emitRuntimeObjectStoreAccessor(
          expression.target.target,
          "state",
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
          return `__readRuntimeObjectStore(${local.emitted}, ${JSON.stringify(emitRuntimeStoreRoot("state"))}, ${JSON.stringify(expression.property)}, ${emitCollectionStateFallback(localCategory)})`;
        }
        if (local?.kind === "entityRef") {
          if (local.collectionName) {
            return `__readRuntimeObjectStore(${local.emitted}, ${JSON.stringify(emitRuntimeStoreRoot("state"))}, ${JSON.stringify(expression.property)}, ${emitCollectionStateFallback(names.collectionStateFields.get(local.collectionName)?.get(expression.property))})`;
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
        expression.target.kind === "property-access" &&
        expression.target.property === "context" &&
        expression.target.target.kind === "property-access" &&
        expression.target.target.property === "fsm" &&
        (expression.target.target.target.kind === "collection-runtime-object" ||
          expression.target.target.target.kind === "named-runtime-object")
      ) {
        return emitRuntimeObjectStoreAccessor(
          expression.target.target.target,
          "fsm-context",
          expression.property,
          expression.target.target.target.kind === "collection-runtime-object"
            ? names.collectionFsmContextFields
                .get(expression.target.target.target.collectionName)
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
        expression.target.property === "context" &&
        expression.target.target.kind === "property-access" &&
        expression.target.target.property === "fsm" &&
        expression.target.target.target.kind === "identifier"
      ) {
        const local = getLocalBinding(locals, expression.target.target.target.name);
        if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
          const localCategory =
            local.kind === "collectionRuntimeObject"
              ? names.collectionFsmContextFields.get(local.collectionName)?.get(expression.property)
              : local.entityName
                ? findEntity(entity, local.entityName)?.fsmContextFields.find(
                    (field) => field.name === expression.property,
                  )?.category
                : undefined;
          return `__readRuntimeObjectStore(${local.emitted}, ${JSON.stringify(emitRuntimeStoreRoot("fsm-context"))}, ${JSON.stringify(expression.property)}, ${emitCollectionStateFallback(localCategory)})`;
        }
      }
      if (
        expression.property === "state" &&
        (expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object" ||
          expression.target.kind === "parent-runtime-object")
      ) {
        return `(${emitRuntimeObjectWrapperExpression(expression.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}?.state ?? {})`;
      }
      if (
        expression.property === "state" &&
        expression.target.kind === "property-access" &&
        expression.target.property === "entity" &&
        (expression.target.target.kind === "collection-runtime-object" ||
          expression.target.target.kind === "named-runtime-object" ||
          expression.target.target.kind === "parent-runtime-object")
      ) {
        return `(${emitRuntimeObjectWrapperExpression(expression.target.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}?.state ?? {})`;
      }
      if (
        expression.property === "context" &&
        expression.target.kind === "property-access" &&
        expression.target.property === "fsm" &&
        (expression.target.target.kind === "collection-runtime-object" ||
          expression.target.target.kind === "named-runtime-object" ||
          expression.target.target.kind === "parent-runtime-object")
      ) {
        return `(${emitRuntimeObjectWrapperExpression(expression.target.target, entity, binding, bindingMap, names, locals, selfStoreBinding)}?.fsm?.context ?? {})`;
      }
      if (
        expression.property === "entity" &&
        (expression.target.kind === "collection-runtime-object" ||
          expression.target.kind === "named-runtime-object" ||
          expression.target.kind === "parent-runtime-object")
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
          if (expression.property === "fsm") {
            return `(${local.emitted}?.fsm ?? {})`;
          }
        }
      }
      if (expression.target.kind === "element-access") {
        const runtimeObject = emitExpression(
          expression.target,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        if (expression.property === "state") {
          return `(${runtimeObject}?.state ?? {})`;
        }
        if (expression.property === "fsm") {
          return `(${runtimeObject}?.fsm ?? {})`;
        }
      }
      if (expression.property === "state" || expression.property === "context") {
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
    case "parent-runtime-object":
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
      if (expression.helper === "lerp") {
        return `(${emitExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)} + ((${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}) - (${emitExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})) * (${emitExpression(expression.args[2]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}))`;
      }
      if (expression.helper === "lerpVec2") {
        const from = emitExpression(
          expression.args[0]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const to = emitExpression(
          expression.args[1]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const t = emitExpression(
          expression.args[2]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        return `new Vector3(${from}.x + ((${to}.x) - (${from}.x)) * (${t}), ${from}.y + ((${to}.y) - (${from}.y)) * (${t}), ${from}.z + ((${to}.z) - (${from}.z)) * (${t}))`;
      }
      if (expression.helper === "lerpVec3") {
        const from = emitExpression(
          expression.args[0]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const to = emitExpression(
          expression.args[1]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const t = emitExpression(
          expression.args[2]!,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        return `new Vector3(${from}.x + ((${to}.x) - (${from}.x)) * (${t}), ${from}.y + ((${to}.y) - (${from}.y)) * (${t}), ${from}.z + ((${to}.z) - (${from}.z)) * (${t}))`;
      }
      if (expression.helper === "raycast") {
        return `__raycast(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
      }
      if (expression.helper === "query") {
        const [targetArg, predicateArg] = expression.args;
        const emittedTarget = targetArg
          ? emitExpression(targetArg, entity, binding, bindingMap, names, locals, selfStoreBinding)
          : "undefined";
        if (predicateArg?.kind === "pipe-filter") {
          const emittedPredicate = emitQueryPredicate(
            predicateArg,
            targetArg,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
          return `__query(${emittedTarget}, (${predicateArg.paramName}) => ${emittedPredicate})`;
        }
        return `__query(${emittedTarget})`;
      }
      if (expression.helper === "queryChanges") {
        const [targetArg, predicateArg] = expression.args;
        const emittedTarget = targetArg
          ? emitExpression(targetArg, entity, binding, bindingMap, names, locals, selfStoreBinding)
          : "undefined";
        if (predicateArg?.kind === "pipe-filter") {
          const emittedPredicate = emitQueryPredicate(
            predicateArg,
            targetArg,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
          return `__queryChanges(${emittedTarget}, (${predicateArg.paramName}) => ${emittedPredicate})`;
        }
        return `__queryChanges(${emittedTarget})`;
      }
      if (expression.helper === "destroyed") {
        return `__destroyedSource(${emitExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "overlapChanges") {
        return `__queryChanges(${emitExpression({ kind: "helper-call", helper: "overlap", args: expression.args }, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "overlap") {
        return `__overlap(${emitEntityExpression({ kind: "identifier", name: "self" }, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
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
      if (expression.helper === "transition") {
        return `__transitionState(${binding}, ${emitExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}${expression.args[1] ? `, ${emitExpression(expression.args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""})`;
      }
      if (expression.helper === "sendState") {
        return `__sendState(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}${expression.args[2] ? `, ${emitExpression(expression.args[2], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""})`;
      }
      if (expression.helper === "sendStateSync") {
        return `__sendStateSync(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}${expression.args[2] ? `, ${emitExpression(expression.args[2], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""})`;
      }
      if (expression.helper === "currentState") {
        return `__currentState(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "stateChanges") {
        return `__stateChanges(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "hitsPointer") {
        return `__hitsPointer(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "matchesState") {
        return `__matchesState(${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(expression.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "isOverlapping") {
        return `__isOverlapping(${emitEntityExpression({ kind: "identifier", name: "self" }, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitEntityExpression(expression.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
      }
      if (expression.helper === "claimEntity") {
        const target = expression.args[0];
        if (!target) {
          return "false";
        }
        const emittedTarget = emitEntityExpression(
          target,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const channel = expression.args[1]
          ? emitExpression(
              expression.args[1],
              entity,
              binding,
              bindingMap,
              names,
              locals,
              selfStoreBinding,
            )
          : `"default"`;
        return `__claimEntity(${emittedTarget}, ${channel})`;
      }
      if (expression.helper === "spawn") {
        const target = expression.args[0];
        if (target?.kind === "resource" && target.resource === "prefab") {
          const functionName = `__renderTemplate_prefab_${sanitizeRenderName(target.name)}`;
          const prefabEntity = names.prefabEntities.get(target.name);
          const overrides = expression.args[1];
          const initBody =
            overrides && prefabEntity
              ? emitSpawnOverrideInitBody(
                  overrides,
                  target.name,
                  prefabEntity,
                  "__spawned",
                  entity,
                  binding,
                  bindingMap,
                  names,
                  locals,
                  selfStoreBinding,
                )
              : "";
          const hasPosOverride =
            overrides?.kind === "object-literal" &&
            overrides.entries.some((entry) => entry.key === "pos");
          const initArg = initBody ? `, (__spawned) => {\n${initBody}\n}` : "";
          const defaultMove = hasPosOverride
            ? ""
            : ` __moveEntityTo(__spawned, Position.x[${binding}] ?? 0, Position.y[${binding}] ?? 0, Position.z[${binding}] ?? 0);`;
          return `(() => { const __spawned = ${functionName}(world.root?.entity ?? ${binding}${initArg});${defaultMove} return __spawned; })()`;
        }
        return `null`;
      }
      return `${expression.helper}(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding)).join(", ")})`;
    case "pipe-step":
    case "pipe-filter":
    case "source-map":
    case "observe-callback":
      throw new Error("Pipe step expressions cannot be emitted directly.");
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
    expression.kind === "named-runtime-object" ||
    expression.kind === "parent-runtime-object"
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
