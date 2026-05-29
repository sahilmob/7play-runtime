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
  collectCollectionComponentFields,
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
  parentWrapperBinding: string | undefined,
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
    parentWrapperBinding,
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
  parentWrapperBinding: string | undefined,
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
  if (entity.dataComponents.length > 0) {
    lines.push(...buildDataComponentStorageDeclarations(entity, storeBinding));
    lines.push(
      ...buildDataComponentStorageInitialization(entity, binding, bindingMap, names, storeBinding),
    );
  }
  lines.push(`const ${fsmContextBinding} = {};`);
  lines.push(
    `const ${wrapperBinding} = { entity: ${binding}, parent: ${parentWrapperBinding ?? "null"}, state: {}, components: {}, fsm: { context: ${fsmContextBinding} } };`,
  );
  lines.push(...buildNamedEntityStateProxyLines(entity, binding, storeBinding, wrapperBinding));
  lines.push(
    ...buildNamedEntityDataComponentProxyLines(entity, binding, storeBinding, wrapperBinding),
  );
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
        wrapperBinding,
      ),
    );
  }

  for (const collection of entity.collections.values()) {
    lines.push(
      buildCollection(
        collection,
        binding,
        wrapperBinding,
        bindingMap,
        names,
        state,
        emitStatements,
      ),
    );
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
    lines.push(`__pendingSetups.push(() => {\n${indent(setupBody)}\n});`);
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
  const templateRootBinding = `__${sanitizeRenderName(functionName)}Root`;
  const templateParentBinding = `__${sanitizeRenderName(functionName)}Parent`;
  const templateInitBinding = `__${sanitizeRenderName(functionName)}Init`;
  const templateBindingMap = new Map<string, string>();
  collectTemplateBindings(entity, templateRootBinding, templateBindingMap);
  const declarations = collectTemplateStateDeclarations(entity, templateBindingMap);
  const body = buildRenderTemplateEntityBody(
    entity,
    templateRootBinding,
    templateParentBinding,
    templateBindingMap,
    state,
    emitStatements,
  );
  return [
    declarations.join("\n"),
    `const ${functionName} = (${templateParentBinding}, ${templateInitBinding}) => {\n${indent(`const __pendingSetups = [];\n${body}\nif (${templateInitBinding}) {\n  ${templateInitBinding}(${templateRootBinding});\n}\nfor (const __setup of __pendingSetups) {\n  __setup();\n}\nreturn ${templateRootBinding};`)}\n};`,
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
    collectionComponentFields: new Map(),
    collectionFsmContextFields: new Map(),
    collectionStateFields: new Map(),
    prefabEntities: state.program.prefabs,
    modelNames: new Set(state.program.models.keys()),
    spatialProfile: resolveGeneratorSpatialProfile(state.program),
    spriteNames: new Set(state.program.sprites.keys()),
    soundNames: new Set(state.program.sounds.keys()),
  };
  collectCollectionStateFields(state.program.root, names.collectionStateFields);
  collectCollectionFsmContextFields(state.program.root, names.collectionFsmContextFields);
  collectCollectionComponentFields(state.program.root, names.collectionComponentFields);

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorageInitialization(entity, binding, bindingMap, names).join("\n"));
  }
  if (entity.dataComponents.length > 0) {
    lines.push(...buildDataComponentStorageDeclarations(entity, binding));
    lines.push(
      ...buildDataComponentStorageInitialization(entity, binding, bindingMap, names, binding),
    );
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
    lines.push(`__pendingSetups.push(() => {\n${indent(setupBodies)}\n});`);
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
  parentWrapperBinding: string,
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
  if (collection.item.dataComponents.length > 0) {
    lines.push(...buildDataComponentStorageDeclarations(collection.item, itemStateBinding));
  }

  lines.push(
    `const ${positionsBinding} = ${collection.from ? emitCollectionExpression(collection.from, collection.item, itemBinding, bindingMap, names) : "[]"};`,
  );
  lines.push(`for (let __index = 0; __index < ${positionsBinding}.length; __index += 1) {`);
  lines.push(
    indent(
      (() => {
        const itemSetupBody = emitSetupBodies(
          collection.item,
          itemBinding,
          bindingMap,
          names,
          state,
          emitStatements,
          itemStateBinding,
        );

        return [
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
            parentWrapperBinding,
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
          `const ${itemWrapperBinding} = { entity: ${itemBinding}, parent: ${parentWrapperBinding}, state: {}, components: {}, fsm: { context: ${itemFsmContextBinding} } };`,
          ...buildCollectionStateProxyLines(
            collection.item,
            itemBinding,
            itemStateBinding,
            itemWrapperBinding,
          ),
          ...buildCollectionDataComponentProxyLines(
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
          ...[...collection.item.children.values()].map((child) =>
            buildEntityInternal(
              child,
              itemBinding,
              bindingMap,
              names,
              state,
              emitStatements,
              `${itemBinding}_${sanitizeRenderName(child.name)}`,
              `${itemStateBinding}_${sanitizeRenderName(child.name)}`,
              itemWrapperBinding,
            ),
          ),
          itemSetupBody ? `__pendingSetups.push(() => {\n${indent(itemSetupBody)}\n});` : "",
          `${collectionBinding}[__index] = ${itemWrapperBinding};`,
        ]
          .filter(Boolean)
          .join("\n");
      })(),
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
  parentWrapperBinding: string,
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
  if (entity.dataComponents.length > 0) {
    lines.push(
      ...buildDataComponentStorageInitialization(entity, binding, bindingMap, names, storeBinding),
    );
    lines.push(
      ...buildCollectionDataComponentInitializationOverrides(entity, binding, storeBinding),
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

  return lines.join("\n");
}

function buildDataComponentStorageDeclarations(
  entity: LoweredEntityModel,
  storeBinding: string,
): string[] {
  const lines: string[] = [];

  for (const component of entity.dataComponents) {
    const scalarFields = component.fields.filter(
      (field) => field.category !== "string" && field.category !== "structured",
    );
    const stringFields = component.fields.filter((field) => field.category === "string");
    const objectFields = component.fields.filter((field) => field.category === "structured");
    const storePrefix = `${storeBinding}_component_${sanitizeRenderName(component.name)}`;

    if (scalarFields.length > 0) {
      lines.push(
        `const ${storePrefix} = createStoreComponent({ ${scalarFields
          .map((field) => `${field.name}: "${field.category === "boolean" ? "ui8" : "f32"}"`)
          .join(", ")} });`,
      );
    }
    if (stringFields.length > 0) {
      lines.push(
        `const ${storePrefix}_strings = createStoreComponent({ ${stringFields
          .map((field) => `${field.name}: "ui32"`)
          .join(", ")} });`,
      );
    }
    if (objectFields.length > 0) {
      lines.push(
        `const ${storePrefix}_objects = createObjectStoreComponent({ ${objectFields
          .map((field) => `${field.name}: true`)
          .join(", ")} });`,
      );
    }
  }

  return lines;
}

function buildDataComponentStorageInitialization(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  storeBinding: string,
): string[] {
  const lines: string[] = [];

  for (const component of entity.dataComponents) {
    const scalarFields = component.fields.filter(
      (field) => field.category !== "string" && field.category !== "structured",
    );
    const stringFields = component.fields.filter((field) => field.category === "string");
    const objectFields = component.fields.filter((field) => field.category === "structured");
    const storePrefix = `${storeBinding}_component_${sanitizeRenderName(component.name)}`;

    if (scalarFields.length > 0) {
      lines.push(`addComponent(world, ${storePrefix}, ${binding});`);
      for (const field of scalarFields) {
        lines.push(
          `${storePrefix}.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names, new Map(), storeBinding)};`,
        );
      }
    }
    if (stringFields.length > 0) {
      lines.push(`addComponent(world, ${storePrefix}_strings, ${binding});`);
      for (const field of stringFields) {
        lines.push(
          `${storePrefix}_strings.${field.name}[${binding}] = __internRuntimeString(world, ${emitExpression(field.initializer, entity, binding, bindingMap, names, new Map(), storeBinding)});`,
        );
      }
    }
    if (objectFields.length > 0) {
      lines.push(`addComponent(world, ${storePrefix}_objects, ${binding});`);
      for (const field of objectFields) {
        lines.push(
          `${storePrefix}_objects.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names, new Map(), storeBinding)};`,
        );
      }
    }
  }

  return lines;
}

function buildCollectionDataComponentInitializationOverrides(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
): string[] {
  const lines: string[] = [];

  for (const component of entity.dataComponents) {
    const componentAccessor = `__resolved.${component.name}`;
    for (const field of component.fields) {
      const storePrefix = `${storeBinding}_component_${sanitizeRenderName(component.name)}`;
      const storeAccessor =
        field.category === "string"
          ? `${storePrefix}_strings.${field.name}[${binding}]`
          : field.category === "structured"
            ? `${storePrefix}_objects.${field.name}[${binding}]`
            : `${storePrefix}.${field.name}[${binding}]`;
      const nextValue =
        field.category === "string"
          ? `__internRuntimeString(world, ${componentAccessor}.${field.name})`
          : `${componentAccessor}.${field.name}`;
      lines.push(
        `if (__resolved && typeof __resolved === "object" && ${JSON.stringify(component.name)} in __resolved && ${componentAccessor} && typeof ${componentAccessor} === "object" && ${JSON.stringify(field.name)} in ${componentAccessor}) { ${storeAccessor} = ${nextValue}; }`,
      );
    }
  }

  return lines;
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

function buildCollectionDataComponentProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  wrapperBinding: string,
): string[] {
  return buildDataComponentProxyLines(entity, binding, storeBinding, wrapperBinding);
}

function buildNamedEntityDataComponentProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  wrapperBinding: string,
): string[] {
  return buildDataComponentProxyLines(entity, binding, storeBinding, wrapperBinding);
}

function buildDataComponentProxyLines(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  wrapperBinding: string,
): string[] {
  const lines: string[] = [];

  for (const component of entity.dataComponents) {
    lines.push(`${wrapperBinding}.components[${JSON.stringify(component.name)}] = {};`);
    for (const field of component.fields) {
      const componentStore = resolveDataComponentStoreAccessor(
        entity,
        binding,
        storeBinding,
        component.name,
        field.name,
      );
      const getter =
        field.category === "string"
          ? `() => __resolveRuntimeString(world, ${componentStore})`
          : `() => ${componentStore}`;
      lines.push(
        `Object.defineProperty(${wrapperBinding}.components[${JSON.stringify(component.name)}], ${JSON.stringify(field.name)}, { enumerable: true, get: ${getter} });`,
      );
    }
  }

  return lines;
}

function resolveDataComponentStoreAccessor(
  entity: LoweredEntityModel,
  binding: string,
  storeBinding: string,
  componentName: string,
  fieldName: string,
): string {
  const storePrefix = `${storeBinding}_component_${sanitizeRenderName(componentName)}`;
  const field = entity.dataComponents
    .find((component) => component.name === componentName)
    ?.fields.find((candidate) => candidate.name === fieldName);
  if (field?.category === "string") {
    return `${storePrefix}_strings.${fieldName}[${binding}]`;
  }
  if (field?.category === "structured") {
    return `${storePrefix}_objects.${fieldName}[${binding}]`;
  }
  return `${storePrefix}.${fieldName}[${binding}]`;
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
    lines.push(...buildFsmContextStorageDeclarations(current, binding));
    for (const child of current.children.values()) {
      visit(child);
    }
  };

  visit(entity);
  return lines;
}
