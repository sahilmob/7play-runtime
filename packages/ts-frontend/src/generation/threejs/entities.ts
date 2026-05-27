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
  buildFsmContextStorageDeclarations,
  buildFsmContextStorageInitialization,
  buildStateStorage,
  buildStateStorageDeclarations,
  buildStateStorageInitialization,
  isCanonicalNumericStateField,
  resolveCanonicalStateStore,
} from "./state";
import type { EmitStatementsFn, GeneratorNames, GeneratorState } from "./shared";
import {
  collectCollectionFsmContextFields,
  collectCollectionStateFields,
  indent,
  type LocalBinding,
  resolveGeneratorSpatialProfile,
  sanitizeRenderName,
  wrapRepeatedRenderFrame,
} from "./shared";

function withPipeScope<T>(state: GeneratorState, scope: string, callback: () => T): T {
  const previousScope = state.currentPipeScope;
  state.currentPipeScope = scope;
  try {
    return callback();
  } finally {
    state.currentPipeScope = previousScope;
  }
}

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
  const fsmContextBinding = `__${sanitizeRenderName(binding)}FsmContext`;

  lines.push(
    `const ${binding} = __createRuntimeEntity(new Group()${parentBinding ? `, ${parentBinding}` : ""});`,
  );
  if (entity.path !== "root") {
    lines.push(`__setDebugEntityName(${binding}, ${JSON.stringify(entity.name)});`);
  }

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorage(entity, binding, bindingMap, names, storeBinding));
  }
  if (entity.fsmContextFields.length > 0) {
    lines.push(...buildFsmContextStorageDeclarations(entity, storeBinding));
    lines.push(
      ...buildFsmContextStorageInitialization(entity, binding, bindingMap, names, storeBinding),
    );
  }
  lines.push(`const ${fsmContextBinding} = {};`);
  lines.push(
    `const ${wrapperBinding} = { entity: ${binding}, state: {}, fsm: { context: ${fsmContextBinding} } };`,
  );
  lines.push(...buildNamedEntityStateProxyLines(entity, binding, storeBinding, wrapperBinding));
  lines.push(
    ...buildNamedEntityFsmContextProxyLines(entity, binding, storeBinding, fsmContextBinding),
  );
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
        `${wrapperBinding}.fsm.context`,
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

  const setupBody = emitSetupBodies(
    entity,
    binding,
    bindingMap,
    names,
    state,
    emitStatements,
    storeBinding,
  );
  if (setupBody) {
    lines.push(setupBody);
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
  contextBinding: string,
): string {
  const lines = [
    `__attachEntityStateMachine(${binding}, __registerStateMachine({ initial: ${emitExpression(fsm.initial, entity, binding, bindingMap, names, new Map(), storeBinding)}, states: ${emitExpression(fsm.states, entity, binding, bindingMap, names, new Map(), storeBinding)} }), ${contextBinding});`,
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
    const body = withPipeScope(
      state,
      `{ kind: "state", entity: ${binding}, state: ${JSON.stringify(handler.state)} }`,
      () =>
        emitStatements(
          stripStaticMotionStatements(handler.body),
          entity,
          binding,
          bindingMap,
          names,
          state,
          new Map(),
          [],
          storeBinding,
        ),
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

function emitSetupBodies(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
  storeBinding: string,
): string {
  const bodies: string[] = [];

  for (const system of entity.onStart) {
    const scope =
      entity.path === "root"
        ? `{ kind: "world", key: "root" }`
        : `{ kind: "entity", entity: ${binding} }`;
    const body = withPipeScope(state, scope, () =>
      emitStatements(
        system.body,
        entity,
        binding,
        bindingMap,
        names,
        state,
        new Map(),
        [],
        storeBinding,
      ),
    );
    if (body.trim()) {
      bodies.push(`{\n${indent(body)}\n}`);
    }
  }

  return bodies.join("\n");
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
    const body = withPipeScope(
      state,
      `{ kind: "state", entity: ${binding}, state: ${JSON.stringify(handler.state)} }`,
      () =>
        emitStatements(
          handler.body,
          entity,
          binding,
          bindingMap,
          names,
          state,
          new Map(),
          [],
          storeBinding,
        ),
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
    collectionFsmContextFields: new Map(),
    collectionStateFields: new Map(),
    modelNames: new Set(state.program.models.keys()),
    spatialProfile: resolveGeneratorSpatialProfile(state.program),
    spriteNames: new Set(state.program.sprites.keys()),
    soundNames: new Set(state.program.sounds.keys()),
  };
  collectCollectionStateFields(state.program.root, names.collectionStateFields);
  collectCollectionFsmContextFields(state.program.root, names.collectionFsmContextFields);

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorageInitialization(entity, binding, bindingMap, names).join("\n"));
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names, binding);
    if (emitted) {
      lines.push(emitted);
    }
  }

  const setupBodies = emitSetupBodies(
    entity,
    binding,
    bindingMap,
    names,
    state,
    emitStatements,
    binding,
  );
  if (setupBodies.trim()) {
    lines.push(setupBodies);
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
  if (entity.features.interactions.dragSource) {
    lines.push(`addComponent(world, Draggable, ${binding});`);
    lines.push(`addComponent(world, DragState, ${binding});`);
  }

  const motionStatements = collectStaticMotionStatements(entity);
  const emittedMotion = emitMotionStatements(binding, motionStatements, entity, bindingMap, names);
  if (emittedMotion) {
    lines.push(emittedMotion);
  }

  const updateBodies: string[] = [];
  for (const system of entity.onUpdate) {
    const body = withPipeScope(state, `{ kind: "entity", entity: ${binding} }`, () =>
      emitStatements(
        stripStaticMotionStatements(system.body),
        entity,
        binding,
        bindingMap,
        names,
        state,
        new Map(),
        [],
        storeBinding,
      ),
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
  const itemFsmContextBinding = `__${collectionBinding}FsmContext`;
  const positionsBinding = `__${collectionBinding}Positions`;
  const lines: string[] = [
    `const ${collectionBinding} = [];`,
    `world.${collection.name} = ${collectionBinding};`,
  ];

  if (collection.item.stateFields.length > 0) {
    lines.push(...buildStateStorageDeclarations(collection.item, itemStateBinding));
  }
  if (collection.item.fsmContextFields.length > 0) {
    lines.push(...buildFsmContextStorageDeclarations(collection.item, itemStateBinding));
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
        `const ${itemFsmContextBinding} = {};`,
        `const ${itemWrapperBinding} = { entity: ${itemBinding}, state: {}, fsm: { context: ${itemFsmContextBinding} } };`,
        ...buildCollectionStateProxyLines(
          collection.item,
          itemBinding,
          itemStateBinding,
          itemWrapperBinding,
        ),
        ...buildCollectionFsmContextProxyLines(
          collection.item,
          itemBinding,
          itemStateBinding,
          itemFsmContextBinding,
        ),
        collection.item.fsm
          ? emitStateMachine(
              collection.item.fsm,
              collection.item,
              itemBinding,
              bindingMap,
              names,
              state,
              emitStatements,
              itemStateBinding,
              itemFsmContextBinding,
            )
          : "",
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
  if (entity.fsmContextFields.length > 0) {
    lines.push(
      ...buildFsmContextStorageInitialization(entity, binding, bindingMap, names, storeBinding),
    );
    lines.push(...buildCollectionFsmContextInitializationOverrides(entity, binding, storeBinding));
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
    const storeId = canonicalStore
      ? canonicalStore.replace(/\[.*$/, "")
      : field.category === "string"
        ? `${storeBinding}_state_strings`
        : field.category === "structured"
          ? `${storeBinding}_state_objects`
          : `${storeBinding}_state`;
    const valueExpression =
      field.category === "string" ? `__internRuntimeString(world, value)` : `value`;
    const setter = `(value) => { const __prev = ${storeAccessor}; ${storeAccessor} = ${valueExpression}; __commitStateWrite(${JSON.stringify(storeId)}, ${JSON.stringify(field.name)}, ${binding}, __prev, ${storeAccessor}); }`;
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
    const storeId = canonicalStore
      ? canonicalStore.replace(/\[.*$/, "")
      : field.category === "string"
        ? `${storeBinding}_state_strings`
        : field.category === "structured"
          ? `${storeBinding}_state_objects`
          : `${storeBinding}_state`;
    const valueExpression =
      field.category === "string" ? `__internRuntimeString(world, value)` : `value`;
    const setter = `(value) => { const __prev = ${storeAccessor}; ${storeAccessor} = ${valueExpression}; __commitStateWrite(${JSON.stringify(storeId)}, ${JSON.stringify(field.name)}, ${binding}, __prev, ${storeAccessor}); }`;
    return [
      `Object.defineProperty(${wrapperBinding}.state, ${JSON.stringify(field.name)}, {`,
      `  enumerable: true,`,
      `  get: ${getter},`,
      `  set: ${setter},`,
      `});`,
    ];
  });
}

function buildCollectionFsmContextProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  targetObjectExpression: string,
): string[] {
  return buildFsmContextProxyLines(entity, binding, storeBinding, targetObjectExpression);
}

function buildNamedEntityFsmContextProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  targetObjectExpression: string,
): string[] {
  return buildFsmContextProxyLines(entity, binding, storeBinding, targetObjectExpression);
}

function buildFsmContextProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  targetObjectExpression: string,
): string[] {
  return entity.fsmContextFields.flatMap((field) => {
    const storeAccessor =
      field.category === "string"
        ? `${storeBinding}_fsm_context_state_strings.${field.name}[${binding}]`
        : field.category === "structured"
          ? `${storeBinding}_fsm_context_state_objects.${field.name}[${binding}]`
          : `${storeBinding}_fsm_context_state.${field.name}[${binding}]`;
    const getter =
      field.category === "string"
        ? `() => __resolveRuntimeString(world, ${storeAccessor})`
        : `() => ${storeAccessor}`;
    const storeId =
      field.category === "string"
        ? `${storeBinding}_fsm_context_state_strings`
        : field.category === "structured"
          ? `${storeBinding}_fsm_context_state_objects`
          : `${storeBinding}_fsm_context_state`;
    const valueExpression =
      field.category === "string" ? `__internRuntimeString(world, value)` : `value`;
    const setter = `(value) => { const __prev = ${storeAccessor}; ${storeAccessor} = ${valueExpression}; __commitStateWrite(${JSON.stringify(storeId)}, ${JSON.stringify(field.name)}, ${binding}, __prev, ${storeAccessor}); }`;
    return [
      `Object.defineProperty(${targetObjectExpression}, ${JSON.stringify(field.name)}, {`,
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

function buildCollectionFsmContextInitializationOverrides(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
): string[] {
  return entity.fsmContextFields.flatMap((field) => {
    const valueAccessor = `__resolved.${field.name}`;
    const storeAccessor =
      field.category === "string"
        ? `${storeBinding}_fsm_context_state_strings.${field.name}[${binding}]`
        : field.category === "structured"
          ? `${storeBinding}_fsm_context_state_objects.${field.name}[${binding}]`
          : `${storeBinding}_fsm_context_state.${field.name}[${binding}]`;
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
