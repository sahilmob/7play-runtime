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

function unsupportedAssignmentStateTarget(target: LoweredExpression): never {
  throw new Error(
    `Unsupported indirect state assignment target during threejs generation: ${target.kind}`,
  );
}

function findAssignmentStateCategory(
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

function emitAssignmentRuntimeObjectWrapperExpression(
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

function emitAssignmentCollectionStateFallback(category: StateFieldCategory | undefined): string {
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

function emitAssignmentRuntimeStoreRoot(storeKind: "state" | "fsm-context"): string {
  return storeKind === "fsm-context" ? "fsm.context" : "state";
}

function resolveLocalStoreTargetName(
  target: LoweredExpression,
  storeKind: "state" | "fsm-context",
): string | undefined {
  if (target.kind !== "property-access") {
    return undefined;
  }

  if (
    storeKind === "state" &&
    target.target.kind === "property-access" &&
    target.target.property === "state" &&
    target.target.target.kind === "identifier"
  ) {
    return target.target.target.name;
  }

  if (
    storeKind === "fsm-context" &&
    target.target.kind === "property-access" &&
    target.target.property === "context" &&
    target.target.target.kind === "property-access" &&
    target.target.target.property === "fsm" &&
    target.target.target.target.kind === "identifier"
  ) {
    return target.target.target.target.name;
  }

  return undefined;
}

function getEntityStoreCategory(
  entity: LoweredEntityModel,
  entityName: string,
  stateKey: string,
  storeKind: "state" | "fsm-context",
): StateFieldCategory | undefined {
  if (storeKind === "fsm-context") {
    const visit = (current: LoweredEntityModel): StateFieldCategory | undefined => {
      if (current.name === entityName) {
        return current.fsmContextFields.find((field) => field.name === stateKey)?.category;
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
  return findAssignmentStateCategory(entity, entityName, stateKey);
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
      const initializer = isObservableLoweredSourceExpression(statement.initializer)
        ? emitObservableSourceExpression(
            statement.initializer,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )
        : emitExpression(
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
    case "observe": {
      return emitObserveStatement(
        statement,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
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
    case "state-assignment": {
      if (!statement.stateKey) {
        return "";
      }
      if (statement.target) {
        const localTargetName = resolveLocalStoreTargetName(statement.target, statement.storeKind);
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
            ? `Object.assign({}, ${emitAssignmentCollectionStateFallback(statement.category)}, ${assignedValue})`
            : assignedValue;
        if (
          statement.target.kind === "property-access" &&
          localTargetName &&
          (locals.get(localTargetName)?.kind === "collectionRuntimeObject" ||
            locals.get(localTargetName)?.kind === "namedRuntimeObject" ||
            locals.get(localTargetName)?.kind === "entityRef")
        ) {
          const local = locals.get(localTargetName);
          if (local?.kind === "collectionRuntimeObject" || local?.kind === "namedRuntimeObject") {
            return `__writeRuntimeObjectStore(${local.emitted}, ${JSON.stringify(emitAssignmentRuntimeStoreRoot(statement.storeKind))}, ${JSON.stringify(statement.stateKey)}, ${nextValue});`;
          }
          if (local?.kind === "entityRef") {
            const canonicalStore =
              statement.storeKind === "state" && local.entityName
                ? resolveCanonicalStateStore(entity, local.entityName, statement.stateKey)
                : undefined;
            const category =
              statement.category ??
              (local.entityName
                ? getEntityStoreCategory(
                    entity,
                    local.entityName,
                    statement.stateKey,
                    statement.storeKind,
                  )
                : undefined);
            const storePrefix =
              statement.storeKind === "fsm-context" ? "_fsm_context_state" : "_state";
            const storeSuffix =
              category === "string"
                ? `${storePrefix}_strings`
                : category === "structured"
                  ? `${storePrefix}_objects`
                  : storePrefix;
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
        let targetItem: string;
        if (
          statement.target.kind === "collection-runtime-object" ||
          statement.target.kind === "named-runtime-object"
        ) {
          targetItem = emitAssignmentRuntimeObjectWrapperExpression(
            statement.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
        } else if (
          statement.target.kind === "property-access" &&
          statement.storeKind === "state" &&
          statement.target.property === "state" &&
          (statement.target.target.kind === "collection-runtime-object" ||
            statement.target.target.kind === "named-runtime-object")
        ) {
          targetItem = emitAssignmentRuntimeObjectWrapperExpression(
            statement.target.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
        } else if (
          statement.target.kind === "property-access" &&
          statement.storeKind === "fsm-context" &&
          statement.target.property === "context" &&
          statement.target.target.kind === "property-access" &&
          statement.target.target.property === "fsm" &&
          (statement.target.target.target.kind === "collection-runtime-object" ||
            statement.target.target.target.kind === "named-runtime-object")
        ) {
          targetItem = emitAssignmentRuntimeObjectWrapperExpression(
            statement.target.target.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          );
        } else {
          targetItem = unsupportedAssignmentStateTarget(statement.target);
        }
        return `__writeRuntimeObjectStore(${targetItem}, ${JSON.stringify(emitAssignmentRuntimeStoreRoot(statement.storeKind))}, ${JSON.stringify(statement.stateKey)}, ${nextValue});`;
      }
      const targetBinding =
        statement.entityName === entity.name
          ? binding
          : (bindingMap.get(statement.entityName) ?? statement.entityName);
      const canonicalStore =
        statement.storeKind === "state"
          ? resolveCanonicalStateStore(entity, statement.entityName, statement.stateKey)
          : undefined;
      const storePrefix = statement.storeKind === "fsm-context" ? "_fsm_context_state" : "_state";
      const storeSuffix =
        statement.category === "string"
          ? `${storePrefix}_strings`
          : statement.category === "structured"
            ? `${storePrefix}_objects`
            : storePrefix;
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
      const storeId = canonicalStore
        ? canonicalStore.replace(/\[.*$/, "")
        : `${statement.entityName === entity.name ? selfStoreBinding : targetBinding}${storeSuffix}`;
      const nextValue =
        statement.category === "structured" &&
        statement.operator === "=" &&
        statement.value.kind === "object-literal"
          ? `Object.assign({}, ${targetAccessor}, ${wrappedValue})`
          : wrappedValue;
      return `(() => { const __prev = ${targetAccessor}; ${targetAccessor} = ${nextValue}; __commitStateWrite(${JSON.stringify(storeId)}, ${JSON.stringify(statement.stateKey)}, ${targetBinding}, __prev, ${targetAccessor}); })();`;
    }
    case "expression":
      return `${emitExpression(statement.expression, entity, binding, bindingMap, names, locals, selfStoreBinding)};`;
  }
}

function emitObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const scope = state.currentPipeScope ?? `{ kind: "entity", entity: ${binding} }`;
  const sourceExpression = emitObservableSourceExpression(
    statement.source,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const valueBinding = `__observed${state.nextSyntheticBindingId++}`;
  const callbackLocals = new Map(locals);
  callbackLocals.set(statement.callback.paramName, {
    kind: "value",
    emitted: valueBinding,
  });
  const callbackBody = emitStatements(
    statement.callback.body,
    entity,
    binding,
    bindingMap,
    names,
    state,
    callbackLocals,
    [],
    selfStoreBinding,
  );
  return `__observeSource(${scope}, ${sourceExpression}, (${valueBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${valueBinding};\n${callbackBody}`,
  )}\n});`;
}

function emitObservableSourceExpression(
  source: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  if (source.kind === "state-access") {
    const targetBinding =
      source.target != null
        ? emitEntityExpression(
            source.target,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )
        : source.entityName === entity.name
          ? binding
          : (bindingMap.get(source.entityName) ?? source.entityName);
    const storeSuffix =
      source.category === "string"
        ? source.storeKind === "fsm-context"
          ? "_fsm_context_state_strings"
          : "_state_strings"
        : source.category === "structured"
          ? source.storeKind === "fsm-context"
            ? "_fsm_context_state_objects"
            : "_state_objects"
          : source.storeKind === "fsm-context"
            ? "_fsm_context_state"
            : "_state";
    const canonicalStore =
      source.storeKind === "state"
        ? resolveCanonicalStateStore(entity, source.entityName, source.stateKey)
        : undefined;
    const storeId = canonicalStore
      ? canonicalStore.replace(/\[.*$/, "")
      : `${source.entityName === entity.name ? selfStoreBinding : (bindingMap.get(source.entityName) ?? source.entityName)}${storeSuffix}`;
    const projector =
      source.category === "string"
        ? `(value) => __resolveRuntimeString(world, value)`
        : `undefined`;
    return `__stateSource(${JSON.stringify(storeId)}, ${JSON.stringify(source.stateKey)}, ${targetBinding}, ${projector})`;
  }

  if (source.kind === "identifier") {
    const local = locals.get(source.name);
    if (local?.kind === "observable") {
      return local.emitted;
    }
    throw new Error(
      `Unsupported observable identifier source during threejs generation: ${source.name}`,
    );
  }

  if (source.kind !== "helper-call") {
    throw new Error(`Unsupported observe source during threejs generation: ${source.kind}`);
  }

  switch (source.helper) {
    case "fromEvent":
      return `__fromEventSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "frame":
      return `__frameSource()`;
    case "tween":
      return `__tweenSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "timer":
      return `__timerSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "interval":
      return `__intervalSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "currentState":
      return `__currentStateSource(${emitEntityExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "stateChanges":
      return `__stateChangesSource(${emitEntityExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "matchesState":
      return `__matchesStateSource(${emitEntityExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(source.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "hitsPointer":
      return `__hitsPointerSource(${emitEntityExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "query":
    case "overlap":
      return `__querySource(() => ${emitExpression(source, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "queryChanges":
      return `__queryChangesSource(() => ${emitExpression({ kind: "helper-call", helper: "query", args: source.args }, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "destroyed":
      return `__destroyedSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "from":
      return `__fromSource(${emitExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "overlapChanges":
      return `__queryChangesSource(() => ${emitExpression({ kind: "helper-call", helper: "overlap", args: source.args }, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "combineLatest":
      return `__combineLatest([${source.args
        .map((arg) =>
          emitObservableSourceExpression(
            arg,
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          ),
        )
        .join(", ")}])`;
    case "filter": {
      const predicateArg = source.args[1];
      if (!predicateArg || predicateArg.kind !== "pipe-filter") {
        throw new Error(`Unsupported filter observe source during threejs generation.`);
      }
      return `__filterSource(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, (${predicateArg.paramName}) => ${emitObservableArrowBody(predicateArg.predicate, entity, binding, bindingMap, names, createObservableCallbackLocals(locals, predicateArg.paramName), selfStoreBinding)})`;
    }
    case "map": {
      const mapperArg = source.args[1];
      if (!mapperArg || mapperArg.kind !== "source-map") {
        return emitExpression(source, entity, binding, bindingMap, names, locals, selfStoreBinding);
      }
      return `__mapSource(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, (${mapperArg.paramName}) => ${emitObservableArrowBody(mapperArg.expression, entity, binding, bindingMap, names, createObservableCallbackLocals(locals, mapperArg.paramName), selfStoreBinding)})`;
    }
    case "concatMap": {
      const mapperArg = source.args[1];
      if (!mapperArg || mapperArg.kind !== "source-map") {
        throw new Error(`Unsupported concatMap observe source during threejs generation.`);
      }
      return `__concatMapSource(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, (${mapperArg.paramName}) => ${emitObservableSourceExpression(mapperArg.expression, entity, binding, bindingMap, names, createObservableCallbackLocals(locals, mapperArg.paramName), selfStoreBinding)})`;
    }
    case "shareLatest":
      return `__shareLatestSource(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "debounceTime":
      return `__debounceTime(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(source.args[1]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    case "distinctUntilChanged":
      return `__distinctUntilChanged(${emitObservableSourceExpression(source.args[0]!, entity, binding, bindingMap, names, locals, selfStoreBinding)})`;
    default:
      throw new Error(
        `Unsupported observe helper source during threejs generation: ${source.helper}`,
      );
  }
}

function createObservableCallbackLocals(
  locals: Map<string, LocalBinding>,
  paramName: string,
): Map<string, LocalBinding> {
  const callbackLocals = new Map(locals);
  callbackLocals.set(paramName, {
    kind: "value",
    emitted: paramName,
  });
  return callbackLocals;
}

function emitObservableArrowBody(
  expression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  const emitted = emitExpression(
    expression,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return expression.kind === "object-literal" ? `(${emitted})` : emitted;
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
        args[1],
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
        args[1],
        entity,
        binding,
        bindingMap,
        locals,
        names,
        selfStoreBinding,
      );
    case "transition":
      return `__transitionState(${binding}, ${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[1] ? `, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
    case "sendState":
      return `__sendState(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[2] ? `, ${emitExpression(args[2], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
    case "sendStateSync":
      return `__sendStateSync(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[2] ? `, ${emitExpression(args[2], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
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
      return `Text.text[${binding}] = __internRuntimeString(world, String(${value}));`;
    }
    case "rotateBy":
      return emitAuthorityMoveLike(
        "__rotateEntityBy",
        args[0],
        args[1],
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
        args[1],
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
    case "claimEntity": {
      const target = args[0];
      if (!target) {
        return "";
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
      const channel = args[1]
        ? emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)
        : `"default"`;
      return `__claimEntity(${emittedTarget}, ${channel});`;
    }
    case "spawn":
      return `${emitExpression(
        {
          kind: "helper-call",
          helper: "spawn",
          args,
        },
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      )};`;
    case "destroy":
      return `__queueDestroyEntity(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[1] ? `, ${emitDestroyOptions(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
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

function emitDestroyOptions(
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

  const destroyerId = expression.entries.find(
    (entry) => entry.kind === "property" && entry.key === "destroyerId",
  );
  if (!destroyerId) {
    return `{}`;
  }

  return `{ destroyerId: ${emitEntityExpression(
    destroyerId.value,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  )} }`;
}

function emitAuthorityMoveLike(
  helperName: "__moveEntityBy" | "__moveEntityTo" | "__rotateEntityBy" | "__rotateEntityTo",
  targetOrVector: LoweredExpression | undefined,
  maybeVector: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  const explicitTarget = maybeVector ? targetOrVector : undefined;
  const vector = maybeVector ?? targetOrVector;
  if (!vector) {
    return "";
  }

  const targetBinding = explicitTarget
    ? emitEntityExpression(
        explicitTarget,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      )
    : binding;

  if (helperName === "__rotateEntityBy" || helperName === "__rotateEntityTo") {
    return emitAuthorityRotationMoveLike(
      helperName,
      targetBinding,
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
  return `${helperName}(${targetBinding}, ${x}, ${y}, ${z});`;
}

function emitAuthorityRotationMoveLike(
  helperName: "__rotateEntityBy" | "__rotateEntityTo",
  targetBinding: string,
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
  return `${helperName}(${targetBinding}, ${rotationAxis === "x" ? emitted : "0"}, ${rotationAxis === "y" ? emitted : "0"}, ${rotationAxis === "z" ? emitted : "0"});`;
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
  if (isObservableLoweredSourceExpression(initializer)) {
    return { kind: "observable", emitted: fallbackName };
  }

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

  if (
    initializer.kind === "helper-call" &&
    initializer.helper === "spawn" &&
    initializer.args[0]?.kind === "resource" &&
    initializer.args[0].resource === "prefab"
  ) {
    const prefabName = initializer.args[0].name;
    return {
      kind: "entityRef",
      emitted: fallbackName,
      entityName: prefabName,
      storeBinding: sanitizeRenderName(prefabName),
    };
  }

  return { kind: "value", emitted: fallbackName };
}

function isObservableLoweredSourceExpression(expression: LoweredExpression): boolean {
  if (expression.kind === "state-access") {
    return true;
  }

  if (expression.kind === "identifier") {
    return false;
  }

  if (expression.kind !== "helper-call") {
    return false;
  }

  if (
    expression.helper === "fromEvent" ||
    expression.helper === "from" ||
    expression.helper === "frame" ||
    expression.helper === "tween" ||
    expression.helper === "timer" ||
    expression.helper === "interval" ||
    expression.helper === "currentState" ||
    expression.helper === "stateChanges" ||
    expression.helper === "matchesState" ||
    expression.helper === "query" ||
    expression.helper === "queryChanges" ||
    expression.helper === "destroyed" ||
    expression.helper === "overlap" ||
    expression.helper === "overlapChanges" ||
    expression.helper === "combineLatest"
  ) {
    return true;
  }

  if (
    expression.helper === "filter" ||
    expression.helper === "map" ||
    expression.helper === "concatMap" ||
    expression.helper === "debounceTime" ||
    expression.helper === "distinctUntilChanged" ||
    expression.helper === "shareLatest"
  ) {
    return !!expression.args[0] && isObservableLoweredSourceExpression(expression.args[0]!);
  }

  return false;
}
