import type {
  LoweredCollectionModel,
  LoweredEntityModel,
  LoweredExpression,
  LoweredStateMachine,
} from "@/lowered-model";

import { emitComponent } from "./components";
import { emitExpression, emitOverlapTarget } from "./expressions";
import {
  collectStaticMotionStatements,
  emitMotionStatements,
  stripStaticMotionStatements,
} from "./motion";
import {
  buildStateStorage,
  buildStateStorageDeclarations,
  buildStateStorageInitialization,
  isCanonicalNumericStateField,
  resolveCanonicalStateStore,
} from "./state";
import type { EmitStatementsFn, GeneratorNames, GeneratorState } from "./shared";
import {
  collectCollectionStateFields,
  indent,
  type LocalBinding,
  resolveGeneratorSpatialProfile,
  sanitizeRenderName,
  wrapRepeatedRenderFrame,
} from "./shared";
import {
  collectOverlapBooleanFlagPairs,
  collectWhileOverlappingStatements,
  getDragBooleanStateMember,
  getTouchBlockMember,
  getTouchStartHandlerBody,
  isPointerFollowDragMoveBody,
  stripDragBooleanAssignments,
} from "./interactions";

export function buildEntity(
  entity: LoweredEntityModel,
  parentBinding: string | undefined,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  return buildEntityInternal(
    entity,
    parentBinding,
    bindingMap,
    names,
    state,
    emitStatements,
    bindingMap.get(entity.path) ?? entity.name,
    bindingMap.get(entity.path) ?? entity.name,
  );
}

function buildEntityInternal(
  entity: LoweredEntityModel,
  parentBinding: string | undefined,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  binding: string,
  storeBinding: string,
): string {
  const lines: string[] = [];
  const wrapperBinding = `__${sanitizeRenderName(binding)}Ref`;

  lines.push(
    `const ${binding} = __createRuntimeEntity(new Group()${parentBinding ? `, ${parentBinding}` : ""});`,
  );
  if (entity.path !== "root") {
    lines.push(`__setDebugEntityName(${binding}, ${JSON.stringify(entity.name)});`);
  }

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorage(entity, binding, bindingMap, names, storeBinding));
  }
  lines.push(`const ${wrapperBinding} = { entity: ${binding}, state: {} };`);
  lines.push(...buildNamedEntityStateProxyLines(entity, binding, storeBinding, wrapperBinding));
  lines.push(`world.${entity.name} = ${wrapperBinding};`);
  lines.push(
    `world.metadata.namedEntitySlots[${binding}] = { owner: world, key: ${JSON.stringify(entity.name)} };`,
  );

  if (entity.fsm) {
    lines.push(
      emitStateMachine(
        entity.fsm,
        entity,
        binding,
        bindingMap,
        names,
        state,
        emitStatements,
        storeBinding,
      ),
    );
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names, storeBinding);
    if (emitted) {
      lines.push(emitted);
    }
  }

  emitInteractionAndMotionSetup(
    lines,
    entity,
    binding,
    bindingMap,
    names,
    state,
    emitStatements,
    storeBinding,
  );

  for (const child of entity.children.values()) {
    const childBinding = bindingMap.get(child.path) ?? child.name;
    lines.push(
      buildEntityInternal(
        child,
        binding,
        bindingMap,
        names,
        state,
        emitStatements,
        childBinding,
        childBinding,
      ),
    );
  }

  for (const collection of entity.collections.values()) {
    lines.push(buildCollection(collection, binding, bindingMap, names, state, emitStatements));
  }

  return lines.join("\n");
}

function emitStateMachine(
  fsm: LoweredStateMachine,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  storeBinding: string,
): string {
  const lines = [
    `__attachEntityStateMachine(${binding}, __registerStateMachine({ initial: ${emitExpression(fsm.initial, entity, binding, bindingMap, names, new Map(), storeBinding)}, states: ${emitExpression(fsm.states, entity, binding, bindingMap, names, new Map(), storeBinding)}, context: ${fsm.context ? emitExpression(fsm.context, entity, binding, bindingMap, names, new Map(), storeBinding) : "{}"} }));`,
  ];

  if (fsm.onEnter.length > 0 || fsm.onExit.length > 0) {
    lines.push(
      `__registerEntityStateLifecycle(${binding}, {\n${indent(
        [
          fsm.onEnter.length > 0
            ? `onEnter: (__world, __transition) => {\n${indent(emitLifecycleSwitch("to", fsm.onEnter, entity, binding, bindingMap, names, state, emitStatements, storeBinding))}\n},`
            : "",
          fsm.onExit.length > 0
            ? `onExit: (__world, __transition) => {\n${indent(emitLifecycleSwitch("from", fsm.onExit, entity, binding, bindingMap, names, state, emitStatements, storeBinding))}\n},`
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
      )}\n});`,
    );
  }

  return lines.join("\n");
}

function emitStateMachineUpdateBodies(
  fsm: LoweredStateMachine,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  storeBinding: string,
): string[] {
  const updateBodies: string[] = [];

  for (const handler of fsm.onUpdate) {
    const body = emitStatements(
      stripStaticMotionStatements(handler.body),
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    if (!body.trim()) {
      continue;
    }
    updateBodies.push(
      `if (__matchesState(${binding}, ${JSON.stringify(handler.state)})) {\n${indent(body)}\n}`,
    );
  }

  return updateBodies;
}

function emitLifecycleSwitch(
  transitionKey: "from" | "to",
  handlers: LoweredStateMachine["onEnter"] | LoweredStateMachine["onExit"],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  storeBinding: string,
): string {
  const lines: string[] = [];

  handlers.forEach((handler: LoweredStateMachine["onEnter"][number], index: number) => {
    const condition = `__transition.${transitionKey} === ${JSON.stringify(handler.state)}`;
    const body = emitStatements(
      handler.body,
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    lines.push(`${index === 0 ? "if" : "else if"} (${condition}) {`);
    lines.push(indent(body || ""));
    lines.push(`}`);
  });

  return lines.join("\n");
}

export function buildRenderTemplateDeclaration(
  entity: LoweredEntityModel,
  functionName: string,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  const templateBindingMap = new Map<string, string>();
  collectTemplateBindings(entity, "__renderRoot", templateBindingMap);
  const declarations = collectTemplateStateDeclarations(entity, templateBindingMap);
  const body = buildRenderTemplateEntityBody(
    entity,
    "__renderRoot",
    "__renderParent",
    templateBindingMap,
    state,
    emitStatements,
  );
  return [
    declarations.join("\n"),
    `const ${functionName} = (__renderParent) => {\n${indent(body)}\n  return __renderRoot;\n};`,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildRenderTemplateEntityBody(
  entity: LoweredEntityModel,
  binding: string,
  parentBinding: string | undefined,
  bindingMap: Map<string, string>,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  const lines: string[] = [
    `const ${binding} = __createRuntimeEntity(new Group()${parentBinding ? `, ${parentBinding}` : ""});`,
  ];
  const names: GeneratorNames = {
    collectionStateFields: new Map(),
    modelNames: new Set(state.program.models.keys()),
    spatialProfile: resolveGeneratorSpatialProfile(state.program),
    spriteNames: new Set(state.program.sprites.keys()),
    soundNames: new Set(state.program.sounds.keys()),
  };
  collectCollectionStateFields(state.program.root, names.collectionStateFields);

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorageInitialization(entity, binding, bindingMap, names).join("\n"));
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names, binding);
    if (emitted) {
      lines.push(emitted);
    }
  }

  emitInteractionAndMotionSetup(lines, entity, binding, bindingMap, names, state, emitStatements);

  for (const child of entity.children.values()) {
    const childBinding =
      bindingMap.get(child.path) ?? `${binding}_${sanitizeRenderName(child.name)}`;
    lines.push(
      buildRenderTemplateEntityBody(
        child,
        childBinding,
        binding,
        bindingMap,
        state,
        emitStatements,
      ),
    );
  }

  return lines.join("\n");
}

function emitInteractionAndMotionSetup(
  lines: string[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  storeBinding = binding,
): void {
  if (entity.events.some((event) => event.kind === "touchStart")) {
    lines.push(`addComponent(world, Touchable, ${binding});`);
    lines.push(`addComponent(world, TouchState, ${binding});`);
  }

  if (
    entity.features.interactions.dragSource ||
    entity.events.some(
      (event) =>
        event.kind === "dragStart" || event.kind === "dragMove" || event.kind === "dragEnd",
    )
  ) {
    lines.push(`addComponent(world, Draggable, ${binding});`);
    lines.push(`addComponent(world, DragState, ${binding});`);
  }

  if (
    entity.events.some((event) => event.kind === "enter" || event.kind === "exit") ||
    collectWhileOverlappingStatements(entity).length > 0
  ) {
    lines.push(`addComponent(world, OverlapLifecycle, ${binding});`);
  }

  const touchBlockMember = getTouchBlockMember(entity);
  if (touchBlockMember) {
    const touchBlockStore =
      resolveCanonicalStateStore(entity, entity.name, touchBlockMember) ??
      `${storeBinding}_state.${touchBlockMember}`;
    lines.push(`__registerTouchBlock(${binding}, ${touchBlockStore}, ${binding});`);
  }

  for (const event of entity.events) {
    if (event.kind !== "touchStart") {
      continue;
    }

    const body = emitStatements(
      getTouchStartHandlerBody(event.body),
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    lines.push(`__registerTouchStartHandler(${binding}, (__event) => {\n${indent(body)}\n});`);
  }

  const consumedOverlapEventIndexes = new Set<number>();
  const overlapBooleanPairs = collectOverlapBooleanFlagPairs(entity, bindingMap, names);
  for (const pair of overlapBooleanPairs) {
    const flagStore =
      resolveCanonicalStateStore(entity, entity.name, pair.flagMember) ??
      `${storeBinding}_state.${pair.flagMember}`;
    const options = pair.gate
      ? `, { gateStore: ${resolveCanonicalStateStore(entity, pair.gate.entityName, pair.gate.stateKey) ?? `${bindingMap.get(pair.gate.entityName) ?? pair.gate.entityName}_state.${pair.gate.stateKey}`}, gateIndex: ${bindingMap.get(pair.gate.entityName) ?? pair.gate.entityName} }`
      : "";
    lines.push(
      `__registerOverlapBooleanFlag(${binding}, ${pair.targetBinding}, ${flagStore}, ${binding}${options});`,
    );
    consumedOverlapEventIndexes.add(pair.enterIndex);
    consumedOverlapEventIndexes.add(pair.exitIndex);
  }

  for (const [eventIndex, event] of entity.events.entries()) {
    if (event.kind !== "enter" && event.kind !== "exit") {
      continue;
    }
    if (consumedOverlapEventIndexes.has(eventIndex)) {
      continue;
    }

    const target = emitOverlapTarget(event.targetArgs[0], bindingMap, names);
    if (!target) {
      continue;
    }

    const body = emitStatements(
      event.body,
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    if (!body.trim()) {
      continue;
    }

    lines.push(
      `${event.kind === "enter" ? "__registerOverlapEnter" : "__registerOverlapExit"}(${binding}, ${target}, () => {\n${indent(body)}\n});`,
    );
  }

  for (const overlapStatement of collectWhileOverlappingStatements(entity)) {
    const target = emitOverlapTarget(overlapStatement.target, bindingMap, names);
    if (!target) {
      continue;
    }

    const body = emitStatements(
      overlapStatement.body,
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    if (!body.trim()) {
      continue;
    }

    lines.push(`__registerOverlapWhile(${binding}, ${target}, () => {\n${indent(body)}\n});`);
  }

  const dragHandlers: string[] = [];
  let hasPointerFollowDragMove = false;
  const dragBooleanStateMember = getDragBooleanStateMember(entity);
  for (const event of entity.events) {
    if (event.kind !== "dragStart" && event.kind !== "dragMove" && event.kind !== "dragEnd") {
      continue;
    }

    if (event.kind === "dragMove" && isPointerFollowDragMoveBody(event.body)) {
      hasPointerFollowDragMove = true;
      continue;
    }

    const body = emitStatements(
      stripDragBooleanAssignments(event.body, event.kind, dragBooleanStateMember),
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    if (!body.trim()) {
      continue;
    }

    const key = event.kind === "dragStart" ? "start" : event.kind === "dragMove" ? "move" : "end";
    dragHandlers.push(`${key}: (__event) => {\n${indent(indent(body))}\n  },`);
  }

  if (hasPointerFollowDragMove) {
    lines.push(`addComponent(world, DragFollowPointer, ${binding});`);
  }

  if (dragBooleanStateMember && !entity.features.canonicalStateBindings.dragActive) {
    lines.push(
      `__registerDragBooleanFlag(${binding}, ${storeBinding}_state.${dragBooleanStateMember}, ${binding});`,
    );
  }

  if (dragHandlers.length > 0) {
    lines.push(`__registerDragHandlers(${binding}, {\n${indent(dragHandlers.join("\n"))}\n});`);
  }

  const motionStatements = collectStaticMotionStatements(entity);
  const emittedMotion = emitMotionStatements(binding, motionStatements, entity, bindingMap, names);
  if (emittedMotion) {
    lines.push(emittedMotion);
  }

  const updateBodies: string[] = [];
  for (const system of entity.systems) {
    const body = emitStatements(
      stripStaticMotionStatements(system.body),
      entity,
      binding,
      bindingMap,
      names,
      state,
      new Map(),
      [],
      storeBinding,
    );
    if (body.trim()) {
      updateBodies.push(`{\n${indent(body)}\n}`);
    }
  }

  if (entity.fsm) {
    updateBodies.push(
      ...emitStateMachineUpdateBodies(
        entity.fsm,
        entity,
        binding,
        bindingMap,
        names,
        state,
        emitStatements,
        storeBinding,
      ),
    );
  }

  if (updateBodies.length > 0) {
    lines.push(`addComponent(world, Updatable, ${binding});`);
    lines.push(
      `__setEntityUpdate(${binding}, () => {\n${indent(wrapRepeatedRenderFrame(binding, updateBodies.join("\n")))}\n});`,
    );
  }
}

function buildCollection(
  collection: LoweredCollectionModel,
  parentBinding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  const collectionBinding = sanitizeRenderName(collection.name);
  const itemBinding = `__${collectionBinding}Item`;
  const itemStateBinding = `${collectionBinding}_item`;
  const itemWrapperBinding = `__${collectionBinding}Ref`;
  const positionsBinding = `__${collectionBinding}Positions`;
  const lines: string[] = [
    `const ${collectionBinding} = [];`,
    `world.${collection.name} = ${collectionBinding};`,
  ];

  if (collection.item.stateFields.length > 0) {
    lines.push(...buildStateStorageDeclarations(collection.item, itemStateBinding));
  }

  lines.push(
    `const ${positionsBinding} = ${collection.from ? emitCollectionExpression(collection.from, collection.item, itemBinding, bindingMap, names) : "[]"};`,
  );
  lines.push(`for (let __index = 0; __index < ${positionsBinding}.length; __index += 1) {`);
  lines.push(
    indent(
      [
        `const __item = ${positionsBinding}[__index];`,
        collection.with
          ? `const __mapped = ${emitCollectionMapper(
              collection,
              collection.item,
              itemBinding,
              bindingMap,
              names,
              state,
              emitStatements,
            )};`
          : "",
        `const __resolved = ${collection.with ? "__mapped" : "__item"};`,
        `const __position = (__resolved && typeof __resolved === "object" && "pos" in __resolved) ? __resolved.pos : __resolved;`,
        buildCollectionItemBody(
          collection.item,
          itemBinding,
          itemStateBinding,
          parentBinding,
          bindingMap,
          names,
          state,
          emitStatements,
        ),
        `world.metadata.runtimeObjectIndexes[${itemBinding}] = __index;`,
        `world.metadata.runtimeObjectSlots[${itemBinding}] = { items: ${collectionBinding}, index: __index };`,
        `Position.x[${itemBinding}] = __position.x;`,
        `Position.y[${itemBinding}] = __position.y;`,
        `Position.z[${itemBinding}] = __position.z;`,
        `const ${itemWrapperBinding} = { entity: ${itemBinding}, state: {} };`,
        ...buildCollectionStateProxyLines(
          collection.item,
          itemBinding,
          itemStateBinding,
          itemWrapperBinding,
        ),
        `${collectionBinding}[__index] = ${itemWrapperBinding};`,
      ].join("\n"),
    ),
  );
  lines.push(`}`);

  return lines.join("\n");
}

function buildCollectionItemBody(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  parentBinding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  const lines: string[] = [
    `const ${binding} = __createRuntimeEntity(new Group(), ${parentBinding});`,
    `__setDebugEntityName(${binding}, ${JSON.stringify(entity.name)});`,
  ];

  if (entity.stateFields.length > 0) {
    lines.push(
      ...buildStateStorageInitialization(entity, binding, bindingMap, names, storeBinding),
    );
    lines.push(...buildCollectionStateInitializationOverrides(entity, binding, storeBinding));
  }

  if (entity.fsm) {
    lines.push(
      emitStateMachine(
        entity.fsm,
        entity,
        binding,
        bindingMap,
        names,
        state,
        emitStatements,
        storeBinding,
      ),
    );
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names, storeBinding);
    if (emitted) {
      lines.push(emitted);
    }
  }

  emitInteractionAndMotionSetup(
    lines,
    entity,
    binding,
    bindingMap,
    names,
    state,
    emitStatements,
    storeBinding,
  );

  for (const child of entity.children.values()) {
    const childBinding = `${binding}_${sanitizeRenderName(child.name)}`;
    const childStoreBinding = `${storeBinding}_${sanitizeRenderName(child.name)}`;
    lines.push(
      buildEntityInternal(
        child,
        binding,
        bindingMap,
        names,
        state,
        emitStatements,
        childBinding,
        childStoreBinding,
      ),
    );
  }

  return lines.join("\n");
}

function buildCollectionStateProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  wrapperBinding: string,
): string[] {
  return entity.stateFields.flatMap((field) => {
    const canonicalStore = resolveCanonicalStateStore(entity, entity.name, field.name);
    const storeAccessor = canonicalStore
      ? `${canonicalStore}[${binding}]`
      : field.category === "string"
        ? `${storeBinding}_state_strings.${field.name}[${binding}]`
        : field.category === "structured"
          ? `${storeBinding}_state_objects.${field.name}[${binding}]`
          : `${storeBinding}_state.${field.name}[${binding}]`;
    const getter =
      field.category === "string"
        ? `() => __resolveRuntimeString(world, ${storeAccessor})`
        : `() => ${storeAccessor}`;
    const setter =
      field.category === "string"
        ? `(value) => { ${storeAccessor} = __internRuntimeString(world, value); }`
        : `(value) => { ${storeAccessor} = value; }`;
    return [
      `Object.defineProperty(${wrapperBinding}.state, ${JSON.stringify(field.name)}, {`,
      `  enumerable: true,`,
      `  get: ${getter},`,
      `  set: ${setter},`,
      `});`,
    ];
  });
}

function buildNamedEntityStateProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  wrapperBinding: string,
): string[] {
  return entity.stateFields.flatMap((field) => {
    const canonicalStore = resolveCanonicalStateStore(entity, entity.name, field.name);
    const storeAccessor = canonicalStore
      ? `${canonicalStore}[${binding}]`
      : field.category === "string"
        ? `${storeBinding}_state_strings.${field.name}[${binding}]`
        : field.category === "structured"
          ? `${storeBinding}_state_objects.${field.name}[${binding}]`
          : `${storeBinding}_state.${field.name}[${binding}]`;
    const getter =
      field.category === "string"
        ? `() => __resolveRuntimeString(world, ${storeAccessor})`
        : `() => ${storeAccessor}`;
    const setter =
      field.category === "string"
        ? `(value) => { ${storeAccessor} = __internRuntimeString(world, value); }`
        : `(value) => { ${storeAccessor} = value; }`;
    return [
      `Object.defineProperty(${wrapperBinding}.state, ${JSON.stringify(field.name)}, {`,
      `  enumerable: true,`,
      `  get: ${getter},`,
      `  set: ${setter},`,
      `});`,
    ];
  });
}

function buildCollectionStateInitializationOverrides(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
): string[] {
  return entity.stateFields.flatMap((field) => {
    if (isCanonicalNumericStateField(entity, field.name)) {
      return [];
    }
    const valueAccessor = `__resolved.${field.name}`;
    const storeAccessor =
      field.category === "string"
        ? `${storeBinding}_state_strings.${field.name}[${binding}]`
        : field.category === "structured"
          ? `${storeBinding}_state_objects.${field.name}[${binding}]`
          : `${storeBinding}_state.${field.name}[${binding}]`;
    const nextValue =
      field.category === "string"
        ? `__internRuntimeString(world, ${valueAccessor})`
        : valueAccessor;
    return `if (__resolved && typeof __resolved === "object" && ${JSON.stringify(field.name)} in __resolved) { ${storeAccessor} = ${nextValue}; }`;
  });
}

function emitCollectionMapper(
  collection: LoweredCollectionModel,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): string {
  if (!collection.with) {
    return "__item";
  }

  const locals = new Map<string, LocalBinding>();
  if (collection.with.itemName) {
    locals.set(collection.with.itemName, { kind: "value", emitted: "__item" });
  }
  if (collection.with.indexName) {
    locals.set(collection.with.indexName, { kind: "value", emitted: "__index" });
  }

  if (collection.with.statements.length === 0) {
    return emitExpression(collection.with.value, entity, binding, bindingMap, names, locals);
  }

  const body = emitStatements(
    collection.with.statements,
    entity,
    binding,
    bindingMap,
    names,
    state,
    new Map(locals),
  );
  const value = emitExpression(collection.with.value, entity, binding, bindingMap, names, locals);
  return `(() => {\n${indent(`${body}\nreturn ${value};`)}\n})()`;
}

function emitCollectionExpression(
  expression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
): string {
  return (
    emitOverlapTarget(expression, bindingMap, names) ??
    emitExpression(expression, entity, binding, bindingMap, names)
  );
}

function collectTemplateBindings(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
): void {
  bindingMap.set(entity.path, binding);
  bindingMap.set(entity.name, binding);
  for (const child of entity.children.values()) {
    collectTemplateBindings(child, `${binding}_${sanitizeRenderName(child.name)}`, bindingMap);
  }
}

function collectTemplateStateDeclarations(
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
): string[] {
  const lines: string[] = [];

  const visit = (current: LoweredEntityModel) => {
    const binding = bindingMap.get(current.path) ?? current.name;
    lines.push(...buildStateStorageDeclarations(current, binding));
    for (const child of current.children.values()) {
      visit(child);
    }
  };

  visit(entity);
  return lines;
}
