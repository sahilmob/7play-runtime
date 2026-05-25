import type { LoweredEntityModel, LoweredExpression, LoweredStatement } from "@/lowered-model";
import type { StateFieldCategory } from "@/analysis/program";

import {
  emitEntityExpression,
  emitExpression,
  emitSoundOptions,
  emitVectorAxisExpression,
} from "./expressions";
import { emitRenderCall } from "./render-templates";
import { resolveCanonicalStateStore } from "./state";
import { indent, sanitizeRenderName } from "./shared";
import type { GeneratorNames, GeneratorState, LocalBinding } from "./shared";

function unsupportedStateTarget(target: LoweredExpression): never {
  throw new Error(
    `Unsupported indirect state assignment target during threejs generation: ${target.kind}`,
  );
}

function getEntityStateCategory(
  entity: LoweredEntityModel,
  entityName: string,
  stateKey: string,
): StateFieldCategory | undefined {
  const visit = (current: LoweredEntityModel): StateFieldCategory | undefined => {
    if (current.name === entityName) {
      return current.stateFields.find((field) => field.name === stateKey)?.category;
    }
    for (const child of current.children.values()) {
      const found = visit(child);
      if (found !== undefined) {
        return found;
      }
    }
    for (const collection of current.collections.values()) {
      const found = visit(collection.item);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  };
  return visit(entity);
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

function emitCollectionStateFallback(category: StateFieldCategory | undefined): string {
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

export function emitStatements(
  statements: LoweredStatement[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  locals: Map<string, LocalBinding> = new Map(),
  loopBindings: string[] = [],
  selfStoreBinding = binding,
): string {
  return statements
    .map((statement) =>
      emitStatement(
        statement,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        loopBindings,
        selfStoreBinding,
      ),
    )
    .filter(Boolean)
    .join("\n");
}

function emitStatement(
  statement: LoweredStatement,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  loopBindings: string[],
  selfStoreBinding: string,
): string {
  switch (statement.kind) {
    case "if": {
      const condition = emitExpression(
        statement.condition,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const thenBody = emitStatements(
        statement.thenBody,
        entity,
        binding,
        bindingMap,
        names,
        state,
        new Map(locals),
        loopBindings,
        selfStoreBinding,
      );
      const elseBody = statement.elseBody
        ? emitStatements(
            statement.elseBody,
            entity,
            binding,
            bindingMap,
            names,
            state,
            new Map(locals),
            loopBindings,
            selfStoreBinding,
          )
        : "";
      return elseBody
        ? `if (${condition}) {\n${indent(thenBody)}\n} else {\n${indent(elseBody)}\n}`
        : `if (${condition}) {\n${indent(thenBody)}\n}`;
    }
    case "for": {
      const loopLocals = new Map(locals);
      const initializer =
        statement.initializerDeclarations && statement.initializerDeclarations.length > 0
          ? `const ${statement.initializerDeclarations
              .map((declaration) => {
                loopLocals.set(declaration.name, {
                  kind: "value",
                  emitted: declaration.name,
                });
                return declaration.initializer
                  ? `${declaration.name} = ${emitExpression(
                      declaration.initializer,
                      entity,
                      binding,
                      bindingMap,
                      names,
                      loopLocals,
                      selfStoreBinding,
                    )}`
                  : declaration.name;
              })
              .join(", ")}`
          : (statement.initializerText ?? "");
      const condition = statement.condition
        ? emitExpression(
            statement.condition,
            entity,
            binding,
            bindingMap,
            names,
            loopLocals,
            selfStoreBinding,
          )
        : "";
      const body = emitStatements(
        statement.body,
        entity,
        binding,
        bindingMap,
        names,
        state,
        loopLocals,
        [...loopBindings, ...(statement.initializerDeclarations?.map((d) => d.name) ?? [])],
        selfStoreBinding,
      );
      return `for (${initializer}; ${condition}; ${statement.incrementorText ?? ""}) {\n${indent(body)}\n}`;
    }
    case "for-of": {
      const loopLocals = new Map(locals);
      loopLocals.set(statement.itemName, { kind: "value", emitted: statement.itemName });
      const iterable = emitExpression(
        statement.iterable,
        entity,
        binding,
        bindingMap,
        names,
        loopLocals,
        selfStoreBinding,
      );
      const body = emitStatements(
        statement.body,
        entity,
        binding,
        bindingMap,
        names,
        state,
        loopLocals,
        [...loopBindings, statement.itemName],
        selfStoreBinding,
      );
      return `for (const ${statement.itemName} of ${iterable}) {\n${indent(body)}\n}`;
    }
    case "const": {
      const initializer = emitExpression(
        statement.initializer,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const localBinding = getLocalBindingForInitializer(
        statement.initializer,
        statement.name,
        initializer,
        entity,
        bindingMap,
        locals,
        selfStoreBinding,
      );
      locals.set(statement.name, localBinding);
      return `const ${statement.name} = ${initializer};`;
    }
    case "helper-call":
      return emitHelperCall(
        statement.helper,
        statement.args,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        loopBindings,
        selfStoreBinding,
      );
    case "while-overlapping":
      return "";
    case "state-assignment": {
      if (!statement.stateKey) {
        return "";
      }
      if (statement.target) {
        const assignedValue = emitExpression(
          statement.value,
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
        const nextValue =
          statement.category === "structured" &&
          statement.operator === "=" &&
          statement.value.kind === "object-literal"
            ? `Object.assign({}, ${emitCollectionStateFallback(statement.category)}, ${assignedValue})`
            : assignedValue;
        if (
          statement.target.kind === "property-access" &&
          statement.target.property === "state" &&
          statement.target.target.kind === "identifier" &&
          (locals.get(statement.target.target.name)?.kind === "collectionRuntimeObject" ||
            locals.get(statement.target.target.name)?.kind === "namedRuntimeObject" ||
            locals.get(statement.target.target.name)?.kind === "entityRef")
        ) {
          const local = locals.get(statement.target.target.name);
          if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
            return `__writeRuntimeObjectState(${local.emitted}, ${JSON.stringify(statement.stateKey)}, ${nextValue});`;
          }
          if (local?.kind === "entityRef") {
            const canonicalStore = local.entityName
              ? resolveCanonicalStateStore(entity, local.entityName, statement.stateKey)
              : undefined;
            const category =
              statement.category ??
              (local.entityName
                ? getEntityStateCategory(entity, local.entityName, statement.stateKey)
                : undefined);
            const storeSuffix =
              category === "string"
                ? "_state_strings"
                : category === "structured"
                  ? "_state_objects"
                  : "_state";
            const targetAccessor = canonicalStore
              ? `${canonicalStore}[${local.emitted}]`
              : `${local.storeBinding ?? local.entityName ?? local.emitted}${storeSuffix}.${statement.stateKey}[${local.emitted}]`;
            const localValue =
              category === "string"
                ? `__internRuntimeString(world, ${assignedValue})`
                : category === "structured" &&
                    statement.operator === "=" &&
                    statement.value.kind === "object-literal"
                  ? `Object.assign({}, ${targetAccessor}, ${assignedValue})`
                  : assignedValue;
            return `${targetAccessor} = ${localValue};`;
          }
        }
        const targetItem =
          statement.target.kind === "collection-runtime-object" ||
          statement.target.kind === "named-runtime-object"
            ? emitRuntimeObjectWrapperExpression(
                statement.target,
                entity,
                binding,
                bindingMap,
                names,
                locals,
                selfStoreBinding,
              )
            : statement.target.kind === "property-access" &&
                statement.target.property === "state" &&
                (statement.target.target.kind === "collection-runtime-object" ||
                  statement.target.target.kind === "named-runtime-object")
              ? emitRuntimeObjectWrapperExpression(
                  statement.target.target,
                  entity,
                  binding,
                  bindingMap,
                  names,
                  locals,
                  selfStoreBinding,
                )
              : unsupportedStateTarget(statement.target);
        return `__writeRuntimeObjectState(${targetItem}, ${JSON.stringify(statement.stateKey)}, ${nextValue});`;
      }
      const targetBinding =
        statement.entityName === entity.name
          ? binding
          : (bindingMap.get(statement.entityName) ?? statement.entityName);
      const canonicalStore = resolveCanonicalStateStore(
        entity,
        statement.entityName,
        statement.stateKey,
      );
      const storeSuffix = statement.category === "string" ? "_state_strings" : "_state";
      const assignedValue = emitExpression(
        statement.value,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const wrappedValue =
        statement.category === "string"
          ? `__internRuntimeString(world, ${assignedValue})`
          : assignedValue;
      const targetAccessor = canonicalStore
        ? `${canonicalStore}[${targetBinding}]`
        : `${statement.entityName === entity.name ? selfStoreBinding : targetBinding}${storeSuffix}.${statement.stateKey}[${targetBinding}]`;
      const nextValue =
        statement.category === "structured" &&
        statement.operator === "=" &&
        statement.value.kind === "object-literal"
          ? `Object.assign({}, ${targetAccessor}, ${wrappedValue})`
          : wrappedValue;
      return `${targetAccessor} = ${nextValue};`;
    }
    case "expression":
      return `${emitExpression(statement.expression, entity, binding, bindingMap, names, locals, selfStoreBinding)};`;
  }
}

function emitHelperCall(
  helper: string,
  args: LoweredExpression[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  loopBindings: string[],
  selfStoreBinding: string,
): string {
  switch (helper) {
    case "moveBy":
      return emitAuthorityMoveLike(
        "__moveEntityBy",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "moveTo":
      return emitAuthorityMoveLike(
        "__moveEntityTo",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "startPath":
      return `__startPath(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[1] ? `, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
    case "stopPath":
      return `__stopPath(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "sendState":
      return `__sendState(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "setText": {
      const value = emitExpression(
        args[0],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      return `Text.text[${binding}] = __internRuntimeString(world, ${value});`;
    }
    case "rotateBy":
      return emitAuthorityMoveLike(
        "__rotateEntityBy",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "rotateTo":
      return emitAuthorityMoveLike(
        "__rotateEntityTo",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "toggleSound": {
      const controller = emitExpression(
        args[0],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      return `${controller}.paused = !${controller}.paused;`;
    }
    case "pauseSound": {
      const controller = emitExpression(
        args[0],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      return `${controller}.paused = true;`;
    }
    case "resumeSound": {
      const controller = emitExpression(
        args[0],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      return `${controller}.paused = false;`;
    }
    case "setVolume":
      return `audioListener.setMasterVolume?.(${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "playSoundOnce":
      return `__createSoundController(${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitSoundOptions(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "destroy":
      return `__queueDestroyEntity(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "activate":
      return `__activateEntity(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "deactivate":
      return `__deactivateEntity(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "render":
      return emitRenderCall(
        args,
        entity,
        binding,
        locals,
        names,
        state,
        loopBindings,
        emitStatements,
      );
    case "log":
      return `console.log(${args
        .map((arg) =>
          emitExpression(arg, entity, binding, bindingMap, names, locals, selfStoreBinding),
        )
        .join(", ")});`;
    default:
      return "";
  }
}

function emitAuthorityMoveLike(
  helperName: "__moveEntityBy" | "__moveEntityTo" | "__rotateEntityBy" | "__rotateEntityTo",
  vector: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  if (!vector) {
    return "";
  }

  if (helperName === "__rotateEntityBy" || helperName === "__rotateEntityTo") {
    return emitAuthorityRotationMoveLike(
      helperName,
      vector,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      selfStoreBinding,
    );
  }

  const x = emitVectorAxisExpression(
    vector,
    "x",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const y = emitVectorAxisExpression(
    vector,
    "y",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const z = emitVectorAxisExpression(
    vector,
    "z",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return `${helperName}(${binding}, ${x}, ${y}, ${z});`;
}

function emitAuthorityRotationMoveLike(
  helperName: "__rotateEntityBy" | "__rotateEntityTo",
  amount: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  const emitted = emitExpression(
    amount,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const rotationAxis = names.spatialProfile.rotationAxis;
  return `${helperName}(${binding}, ${rotationAxis === "x" ? emitted : "0"}, ${rotationAxis === "y" ? emitted : "0"}, ${rotationAxis === "z" ? emitted : "0"});`;
}

function getLocalBindingForInitializer(
  initializer: LoweredExpression,
  fallbackName: string,
  emitted: string,
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): LocalBinding {
  if (initializer.kind === "property-access" && initializer.property === "target") {
    return { kind: "entityRef", emitted: fallbackName };
  }

  if (initializer.kind === "collection-runtime-object") {
    return {
      kind: "collectionRuntimeObject",
      emitted: fallbackName,
      collectionName: initializer.collectionName,
      entityName: initializer.itemEntityName,
      storeBinding: `${sanitizeRenderName(initializer.collectionName)}_item`,
    };
  }
  if (initializer.kind === "named-runtime-object") {
    return {
      kind: "namedRuntimeObject",
      emitted: fallbackName,
      worldEntityName: initializer.worldEntityName,
      entityName: initializer.itemEntityName,
    };
  }

  if (initializer.kind === "identifier") {
    const local = locals.get(initializer.name);
    if (local?.kind === "entityRef") {
      return {
        kind: "entityRef",
        emitted: fallbackName,
        entityName: local.entityName,
        collectionName: local.collectionName,
        storeBinding: local.storeBinding,
      };
    }
    if (local?.kind === "collectionRuntimeObject") {
      return {
        kind: "collectionRuntimeObject",
        emitted: fallbackName,
        collectionName: local.collectionName,
        entityName: local.entityName,
        storeBinding: local.storeBinding,
      };
    }
    if (local?.kind === "namedRuntimeObject") {
      return {
        kind: "namedRuntimeObject",
        emitted: fallbackName,
        worldEntityName: local.worldEntityName,
        entityName: local.entityName,
      };
    }
    const resolvedBinding =
      initializer.name === entity.name
        ? selfStoreBinding
        : (bindingMap.get(initializer.name) ?? initializer.name);
    return {
      kind: "entityRef",
      emitted: fallbackName,
      entityName: initializer.name,
      storeBinding: resolvedBinding,
    };
  }

  return { kind: "value", emitted: fallbackName };
}
