import type { LoweredEntityModel } from "@/lowered-model";

import { emitComponent } from "./components";
import { emitOverlapTarget } from "./expressions";
import {
  collectStaticMotionStatements,
  emitMotionStatements,
  stripStaticMotionStatements,
} from "./motion";
import {
  buildStateStorage,
  buildStateStorageDeclarations,
  buildStateStorageInitialization,
  resolveCanonicalStateStore,
} from "./state";
import type { EmitStatementsFn, GeneratorNames, GeneratorState } from "./shared";
import { indent, sanitizeRenderName, wrapRepeatedRenderFrame } from "./shared";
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
  const binding = bindingMap.get(entity.path) ?? entity.name;
  const lines: string[] = [];

  lines.push(
    `const ${binding} = __createRuntimeEntity(new Group()${parentBinding ? `, ${parentBinding}` : ""});`,
  );
  if (entity.path !== "root") {
    lines.push(`__setDebugEntityName(${binding}, ${JSON.stringify(entity.name)});`);
  }

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorage(entity, binding, bindingMap, names));
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names);
    if (emitted) {
      lines.push(emitted);
    }
  }

  emitInteractionAndMotionSetup(lines, entity, binding, bindingMap, names, state, emitStatements);

  for (const child of entity.children.values()) {
    lines.push(buildEntity(child, binding, bindingMap, names, state, emitStatements));
  }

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
    modelNames: new Set(state.program.models.keys()),
    soundNames: new Set(state.program.sounds.keys()),
  };

  if (entity.stateFields.length > 0) {
    lines.push(buildStateStorageInitialization(entity, binding, bindingMap, names).join("\n"));
  }

  for (const component of entity.components) {
    const emitted = emitComponent(component, binding, entity, bindingMap, names);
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
      `${binding}_state.${touchBlockMember}`;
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
    );
    lines.push(`__registerTouchStartHandler(${binding}, (__event) => {\n${indent(body)}\n});`);
  }

  const consumedOverlapEventIndexes = new Set<number>();
  const overlapBooleanPairs = collectOverlapBooleanFlagPairs(entity, bindingMap, names);
  for (const pair of overlapBooleanPairs) {
    const flagStore =
      resolveCanonicalStateStore(entity, entity.name, pair.flagMember) ??
      `${binding}_state.${pair.flagMember}`;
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

    const body = emitStatements(event.body, entity, binding, bindingMap, names, state);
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

    const body = emitStatements(overlapStatement.body, entity, binding, bindingMap, names, state);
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
      `__registerDragBooleanFlag(${binding}, ${binding}_state.${dragBooleanStateMember}, ${binding});`,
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
    );
    if (body.trim()) {
      updateBodies.push(body);
    }
  }

  for (const event of entity.events) {
    if (event.kind !== "update") {
      continue;
    }

    const body = emitStatements(
      stripStaticMotionStatements(event.body),
      entity,
      binding,
      bindingMap,
      names,
      state,
    );
    if (body.trim()) {
      updateBodies.push(body);
    }
  }

  if (updateBodies.length > 0) {
    lines.push(`addComponent(world, Updatable, ${binding});`);
    lines.push(
      `__setEntityUpdate(${binding}, () => {\n${indent(wrapRepeatedRenderFrame(binding, updateBodies.join("\n")))}\n});`,
    );
  }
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
