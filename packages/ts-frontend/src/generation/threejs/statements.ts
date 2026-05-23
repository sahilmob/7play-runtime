import type { LoweredEntityModel, LoweredExpression, LoweredStatement } from "@/lowered-model";
import type { StateFieldCategory } from "@/analysis/program";

import { emitExpression, emitSoundOptions } from "./expressions";
import { emitMoveLike } from "./motion";
import { emitRenderCall } from "./render-templates";
import { resolveCanonicalStateStore } from "./state";
import { indent, sanitizeRenderName } from "./shared";
import type { GeneratorNames, GeneratorState, LocalBinding } from "./shared";

function unsupportedStateTarget(target: LoweredExpression): never {
  throw new Error(
    `Unsupported indirect state assignment target during threejs generation: ${target.kind}`,
  );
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
  category: StateFieldCategory | undefined,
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
  return `${storeBinding}${storeSuffix}.${stateKey}[${itemEntity}]`;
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
        const targetAccessor =
          statement.target.kind === "collection-item"
            ? emitCollectionStateAccessor(
                statement.target.collectionName,
                statement.stateKey,
                statement.category,
                statement.target.index,
                entity,
                binding,
                bindingMap,
                names,
                locals,
                selfStoreBinding,
              )
            : statement.target.kind === "property-access" &&
                statement.target.property === "state" &&
                statement.target.target.kind === "collection-item"
              ? emitCollectionStateAccessor(
                  statement.target.target.collectionName,
                  statement.stateKey,
                  statement.category ??
                    names.collectionStateFields
                      .get(statement.target.target.collectionName)
                      ?.get(statement.stateKey),
                  statement.target.target.index,
                  entity,
                  binding,
                  bindingMap,
                  names,
                  locals,
                  selfStoreBinding,
                )
              : unsupportedStateTarget(statement.target);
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
        const nextValue =
          statement.category === "structured" &&
          statement.operator === "=" &&
          statement.value.kind === "object-literal"
            ? `Object.assign({}, ${targetAccessor}, ${wrappedValue})`
            : wrappedValue;
        return `${targetAccessor} = ${nextValue};`;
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
      return emitMoveLike(
        "Position",
        "+=",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "moveTo":
      return emitMoveLike(
        "Position",
        "=",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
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
      return emitMoveLike(
        "Rotation",
        "+=",
        args[0],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "rotateTo":
      return emitMoveLike(
        "Rotation",
        "=",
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
      return `__queueDestroyEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "activate":
      return `__activateEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
    case "deactivate":
      return `__deactivateEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)});`;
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

function getLocalBindingForInitializer(
  initializer: LoweredExpression,
  fallbackName: string,
  emitted: string,
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  selfStoreBinding: string,
): LocalBinding {
  if (initializer.kind === "collection-item") {
    return {
      kind: "entity",
      emitted: fallbackName,
      entityName: initializer.itemEntityName,
      storeBinding: `${sanitizeRenderName(initializer.collectionName)}_item`,
    };
  }

  if (initializer.kind === "identifier") {
    const resolvedBinding =
      initializer.name === entity.name
        ? selfStoreBinding
        : (bindingMap.get(initializer.name) ?? initializer.name);
    return {
      kind: "entity",
      emitted: fallbackName,
      entityName: initializer.name,
      storeBinding: resolvedBinding,
    };
  }

  return { kind: "value", emitted: fallbackName };
}
