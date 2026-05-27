import type { LoweredEntityModel, LoweredExpression, LoweredStatement } from "@/lowered-model";
import type { StateFieldCategory } from "@/analysis/program";

import {
  emitEntityExpression,
  emitExpression,
  emitSoundOptions,
  emitVectorAxisExpression,
} from "./expressions";
import { emitRenderCall, ensureRenderTemplateDeclaration } from "./render-templates";
import { resolveCanonicalStateStore } from "./state";
import { findEntity, indent, sanitizeRenderName } from "./shared";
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
        const localTargetName =
          statement.target.kind === "property-access"
            ? statement.storeKind === "state" &&
              statement.target.property === "state" &&
              statement.target.target.kind === "identifier"
              ? statement.target.target.name
              : statement.storeKind === "fsm-context" &&
                  statement.target.property === "context" &&
                  statement.target.target.kind === "property-access" &&
                  statement.target.target.property === "fsm" &&
                  statement.target.target.target.kind === "identifier"
                ? statement.target.target.target.name
                : undefined
            : undefined;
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
  if (statement.source.kind === "state-access") {
    return emitStateObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (statement.source.kind === "helper-call" && statement.source.helper === "currentState") {
    return emitCurrentStateObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (statement.source.kind === "helper-call" && statement.source.helper === "stateChanges") {
    return emitStateChangesObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (statement.source.kind === "helper-call" && statement.source.helper === "matchesState") {
    return emitMatchesStateObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (statement.source.kind === "helper-call" && statement.source.helper === "fromEvent") {
    return emitFromEventObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (
    statement.source.kind === "helper-call" &&
    (statement.source.helper === "query" || statement.source.helper === "overlap")
  ) {
    return emitQueryObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (
    statement.source.kind === "helper-call" &&
    (statement.source.helper === "queryChanges" || statement.source.helper === "overlapChanges")
  ) {
    return emitQueryChangesObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  if (
    statement.source.kind === "helper-call" &&
    (statement.source.helper === "timer" || statement.source.helper === "interval")
  ) {
    return emitTimerObserveStatement(
      statement,
      scope,
      entity,
      binding,
      bindingMap,
      locals,
      names,
      state,
      selfStoreBinding,
    );
  }
  const sourceExpression = emitExpression(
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

  return `__observe(${scope}, () => {\n${indent(
    `const ${valueBinding} = ${sourceExpression};\nif (${valueBinding} == null) {\n${indent("return;")}\n}\nif (Array.isArray(${valueBinding}) && ${valueBinding}.length === 0) {\n${indent("return;")}\n}\n${callbackBody}`,
  )}\n});`;
}

function emitTimerObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const delayExpression = emitExpression(
    source.args[0]!,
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
  const helper = source.helper === "timer" ? "__observeTimer" : "__observeInterval";
  return `${helper}(${scope}, ${delayExpression}, (${valueBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${valueBinding};\n${callbackBody}`,
  )}\n});`;
}

function emitFromEventObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const eventName = emitExpression(
    source.args[0]!,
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
  return `__observeInputEvent(${scope}, ${eventName}, (${valueBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${valueBinding};\n${callbackBody}`,
  )}\n});`;
}

function emitQueryObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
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
  const sourceExpression = emitExpression(
    statement.source,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );

  return `__observeQuery(${scope}, () => ${sourceExpression}, (${valueBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${valueBinding};\n${callbackBody}`,
  )}\n});`;
}

function emitQueryChangesObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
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
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const sourceExpression =
    source.helper === "overlapChanges"
      ? emitExpression(
          {
            kind: "helper-call",
            helper: "overlap",
            args: source.args,
          },
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        )
      : emitExpression(
          {
            kind: "helper-call",
            helper: "query",
            args: source.args,
          },
          entity,
          binding,
          bindingMap,
          names,
          locals,
          selfStoreBinding,
        );
  return `__observeQueryChanges(${scope}, () => ${sourceExpression}, (${valueBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${valueBinding};\n${callbackBody}`,
  )}\n});`;
}

function emitStateObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "state-access" }>;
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
  const nextBinding = `__observed${state.nextSyntheticBindingId++}`;
  const callbackLocals = new Map(locals);
  callbackLocals.set(statement.callback.paramName, {
    kind: "value",
    emitted: nextBinding,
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
  const resolvedValue =
    source.category === "string" ? `__resolveRuntimeString(world, ${nextBinding})` : nextBinding;
  return `__observeState(${scope}, ${JSON.stringify(storeId)}, ${JSON.stringify(source.stateKey)}, ${targetBinding}, (${nextBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${resolvedValue};\n${callbackBody}`,
  )}\n});`;
}

function emitMatchesStateObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const target = source.args[0];
  const expectedState = source.args[1];
  if (!target || !expectedState) {
    return "";
  }
  const targetBinding = emitEntityExpression(
    target,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const expected = emitExpression(
    expectedState,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const nextBinding = `__observed${state.nextSyntheticBindingId++}`;
  const callbackLocals = new Map(locals);
  callbackLocals.set(statement.callback.paramName, {
    kind: "value",
    emitted: nextBinding,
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
  return `__observeState(${scope}, "RuntimeStateMachineState", "value", ${targetBinding}, (${nextBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = __matchesState(${targetBinding}, ${expected});\n${callbackBody}`,
  )}\n});`;
}

function emitCurrentStateObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const target = source.args[0];
  if (!target) {
    return "";
  }
  const targetBinding = emitEntityExpression(
    target,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const nextBinding = `__observed${state.nextSyntheticBindingId++}`;
  const callbackLocals = new Map(locals);
  callbackLocals.set(statement.callback.paramName, {
    kind: "value",
    emitted: nextBinding,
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
  return `__observeState(${scope}, "RuntimeStateMachineState", "value", ${targetBinding}, (${nextBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = __currentState(${targetBinding});\n${callbackBody}`,
  )}\n});`;
}

function emitStateChangesObserveStatement(
  statement: Extract<LoweredStatement, { kind: "observe" }>,
  scope: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = statement.source as Extract<LoweredExpression, { kind: "helper-call" }>;
  const target = source.args[0];
  if (!target) {
    return "";
  }
  const targetBinding = emitEntityExpression(
    target,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const nextBinding = `__observed${state.nextSyntheticBindingId++}`;
  const callbackLocals = new Map(locals);
  callbackLocals.set(statement.callback.paramName, {
    kind: "value",
    emitted: nextBinding,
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
  return `__observeStateChanges(${scope}, ${targetBinding}, (${nextBinding}) => {\n${indent(
    `const ${statement.callback.paramName} = ${nextBinding};\n${callbackBody}`,
  )}\n});`;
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
    case "pipe":
      return emitPipeCall(
        args,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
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
    case "transition":
      return `__sendState(${selfStoreBinding}, ${emitExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[1] ? `, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
    case "sendState":
      return `__sendState(${emitEntityExpression(args[0], entity, binding, bindingMap, names, locals, selfStoreBinding)}, ${emitExpression(args[1], entity, binding, bindingMap, names, locals, selfStoreBinding)}${args[2] ? `, ${emitExpression(args[2], entity, binding, bindingMap, names, locals, selfStoreBinding)}` : ""});`;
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

function emitPipeCall(
  args: LoweredExpression[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  const source = args[0];
  if (!source) {
    return "";
  }

  const pipeId = state.nextSyntheticBindingId++;
  const pipeIdBinding = `__pipe${pipeId}`;
  const currentBinding = `__pipeCurrent${pipeId}`;
  const scope = state.currentPipeScope ?? `{ kind: "entity", entity: ${binding} }`;
  const sourceExpression = emitExpression(
    source,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );

  const emittedStages = emitPipeStages(
    args.slice(1),
    currentBinding,
    undefined,
    pipeIdBinding,
    entity,
    binding,
    bindingMap,
    locals,
    names,
    state,
    selfStoreBinding,
  );

  return `{\n${indent(`const ${pipeIdBinding} = __createPipe(${scope});\nlet ${currentBinding} = ${sourceExpression};\n${emittedStages}`)}\n}`;
}

function emitPipeStages(
  stages: LoweredExpression[],
  currentBinding: string,
  subjectBinding: string | undefined,
  pipeIdBinding: string,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  selfStoreBinding: string,
): string {
  if (stages.length === 0) {
    return `__disposePipe(${pipeIdBinding});`;
  }

  const [stage, ...rest] = stages;
  if (stage?.kind === "pipe-step") {
    const stepLocals = new Map(locals);
    stepLocals.set(stage.paramName, {
      kind: "value",
      emitted: currentBinding,
    });
    const body = emitStatements(
      stage.body,
      entity,
      binding,
      bindingMap,
      names,
      state,
      stepLocals,
      [],
      selfStoreBinding,
    );
    const remainder = emitPipeStages(
      rest,
      currentBinding,
      subjectBinding,
      pipeIdBinding,
      entity,
      binding,
      bindingMap,
      stepLocals,
      names,
      state,
      selfStoreBinding,
    );
    return `${body}\n${remainder}`;
  }
  if (stage?.kind === "pipe-filter") {
    const filterLocals = new Map(locals);
    filterLocals.set(stage.paramName, {
      kind: "value",
      emitted: currentBinding,
    });
    const predicate = emitExpression(
      stage.predicate,
      entity,
      binding,
      bindingMap,
      names,
      filterLocals,
      selfStoreBinding,
    );
    const remainder = emitPipeStages(
      rest,
      currentBinding,
      subjectBinding,
      pipeIdBinding,
      entity,
      binding,
      bindingMap,
      filterLocals,
      names,
      state,
      selfStoreBinding,
    );
    return [
      `if (!(${predicate})) {`,
      indent(`__disposePipe(${pipeIdBinding});\nreturn;`),
      `}`,
      remainder,
    ].join("\n");
  }
  if (stage?.kind !== "helper-call") {
    return `__disposePipe(${pipeIdBinding});`;
  }

  switch (stage.helper) {
    case "take": {
      const count = emitExpression(
        stage.args[0] ?? { kind: "number-literal", value: 1 },
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return [
        `if (${currentBinding} == null) {`,
        indent(`__disposePipe(${pipeIdBinding});\nreturn;`),
        `}`,
        `if (Array.isArray(${currentBinding})) {`,
        indent(
          `${currentBinding} = ${count} === 1 ? (${currentBinding}[0] ?? null) : ${currentBinding}.slice(0, ${count});`,
        ),
        `}`,
        `if (${currentBinding} == null || (Array.isArray(${currentBinding}) && ${currentBinding}.length === 0)) {`,
        indent(`__disposePipe(${pipeIdBinding});\nreturn;`),
        `}`,
        remainder,
      ].join("\n");
    }
    case "delay": {
      const delayMs = emitExpression(
        stage.args[0] ?? { kind: "number-literal", value: 0 },
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return `__pipeDelay(${pipeIdBinding}, ${delayMs}, () => {\n${indent(remainder)}\n});`;
    }
    case "animate": {
      const stepExpression = stage.args[0];
      const optionsExpression = stage.args[1];
      if (
        !stepExpression ||
        stepExpression.kind !== "helper-call" ||
        stepExpression.helper !== "moveTo"
      ) {
        return `__disposePipe(${pipeIdBinding});`;
      }

      const animateLocals = new Map(locals);
      animateLocals.set("$1", {
        kind: "value",
        emitted: currentBinding,
      });
      const duration = emitAnimateDuration(
        optionsExpression,
        entity,
        binding,
        bindingMap,
        names,
        animateLocals,
        selfStoreBinding,
      );
      const target = stepExpression.args[0];
      if (!target) {
        return `__disposePipe(${pipeIdBinding});`;
      }
      const targetX = emitVectorAxisExpression(
        target,
        "x",
        entity,
        binding,
        bindingMap,
        names,
        animateLocals,
        selfStoreBinding,
      );
      const targetY = emitVectorAxisExpression(
        target,
        "y",
        entity,
        binding,
        bindingMap,
        names,
        animateLocals,
        selfStoreBinding,
      );
      const targetZ = emitVectorAxisExpression(
        target,
        "z",
        entity,
        binding,
        bindingMap,
        names,
        animateLocals,
        selfStoreBinding,
      );
      const startId = state.nextSyntheticBindingId++;
      const startX = `__pipeMoveStartX${startId}`;
      const startY = `__pipeMoveStartY${startId}`;
      const startZ = `__pipeMoveStartZ${startId}`;
      const nextX = `__pipeMoveX${startId}`;
      const nextY = `__pipeMoveY${startId}`;
      const nextZ = `__pipeMoveZ${startId}`;
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return [
        `const ${startX} = Position.x[${subjectBinding ?? binding}] ?? 0;`,
        `const ${startY} = Position.y[${subjectBinding ?? binding}] ?? 0;`,
        `const ${startZ} = Position.z[${subjectBinding ?? binding}] ?? 0;`,
        `__pipeAnimate(${pipeIdBinding}, ${duration}, (__progress) => {`,
        indent(
          [
            `const ${nextX} = ${startX} + ((${targetX}) - ${startX}) * __progress;`,
            `const ${nextY} = ${startY} + ((${targetY}) - ${startY}) * __progress;`,
            `const ${nextZ} = ${startZ} + ((${targetZ}) - ${startZ}) * __progress;`,
            `__moveEntityTo(${subjectBinding ?? binding}, ${nextX}, ${nextY}, ${nextZ});`,
          ].join("\n"),
        ),
        `}, () => {`,
        indent(remainder),
        `});`,
      ].join("\n");
    }
    case "spawn": {
      const target = stage.args[0];
      if (!target) {
        return `__disposePipe(${pipeIdBinding});`;
      }
      const resolved =
        target.kind === "resource" && target.resource === "prefab"
          ? (() => {
              const prefabEntity = state.program.prefabs.get(target.name);
              return prefabEntity
                ? { kind: "prefab" as const, name: target.name, entity: prefabEntity }
                : undefined;
            })()
          : target.kind === "identifier"
            ? (() => {
                const targetEntity = findEntity(state.program.root, target.name);
                return targetEntity
                  ? { kind: "entity" as const, name: target.name, entity: targetEntity }
                  : undefined;
              })()
            : undefined;
      if (!resolved) {
        return `__disposePipe(${pipeIdBinding});`;
      }
      const { functionName } = ensureRenderTemplateDeclaration(resolved, state, emitStatements);
      const subjectId = state.nextSyntheticBindingId++;
      const nextSubjectBinding = `__pipeSubject${subjectId}`;
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        nextSubjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return [
        `const ${nextSubjectBinding} = ${functionName}(world.root?.entity ?? ${binding});`,
        `if (${nextSubjectBinding} == null) {`,
        indent(`__disposePipe(${pipeIdBinding});\nreturn;`),
        `}`,
        `__moveEntityTo(${nextSubjectBinding}, Position.x[${binding}] ?? 0, Position.y[${binding}] ?? 0, Position.z[${binding}] ?? 0);`,
        `__pipeAddCleanup(${pipeIdBinding}, () => __queueDestroyEntity(${nextSubjectBinding}));`,
        remainder,
      ].join("\n");
    }
    case "claimEntity": {
      const target = stage.args[0];
      if (!target) {
        return `__disposePipe(${pipeIdBinding});`;
      }
      const channel = stage.args[1]
        ? emitExpression(
            stage.args[1],
            entity,
            binding,
            bindingMap,
            names,
            locals,
            selfStoreBinding,
          )
        : `"default"`;
      const claimedEntity = emitEntityExpression(
        target,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return [
        `if (!__pipeClaimEntity(${pipeIdBinding}, ${claimedEntity}, ${channel})) {`,
        indent(`__disposePipe(${pipeIdBinding});\nreturn;`),
        `}`,
        remainder,
      ].join("\n");
    }
    case "playSoundOnce": {
      const sound = emitExpression(
        stage.args[0]!,
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const options = emitSoundOptions(
        stage.args[1],
        entity,
        binding,
        bindingMap,
        names,
        locals,
        selfStoreBinding,
      );
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return `__createSoundController(${sound}, ${options});\n${remainder}`;
    }
    case "destroyTarget": {
      const targetBinding = `__pipeTarget${state.nextSyntheticBindingId++}`;
      const remainder = emitPipeStages(
        rest,
        currentBinding,
        subjectBinding,
        pipeIdBinding,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        selfStoreBinding,
      );
      return `const ${targetBinding} = __resolvePipeTargetEntity(${currentBinding});\nif (${targetBinding} != null) {\n${indent(`__queueDestroyEntity(${targetBinding});`)}\n}\n${remainder}`;
    }
    default:
      return `__disposePipe(${pipeIdBinding});`;
  }
}

function emitAnimateDuration(
  options: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, LocalBinding>,
  selfStoreBinding: string,
): string {
  if (!options || options.kind !== "object-literal") {
    return "0";
  }
  const durationEntry = options.entries.find((entry) => entry.key === "duration");
  if (!durationEntry) {
    return "0";
  }
  return emitExpression(
    durationEntry.value,
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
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
