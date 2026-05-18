import type { Entity } from "@/generated/ast";
import {
  buildEntityObject,
  buildDynamicComponentUpdateBody,
  generateComponent,
} from "./components";
import {
  generateDragEndEventBody,
  generateDragMoveEventBody,
  generateDragStartEventBody,
  generateOverlapLifecycleRegistration,
  generateTouchStartGuardedBody,
  generateTouchStartEventBody,
  generateUpdateEventBody,
  isPointerFollowDragMoveEvent,
  matchOverlapBooleanFlagEnterEvent,
  matchOverlapBooleanFlagExitEvent,
  matchSelfDragBooleanStateEvent,
  matchTouchBlockedBySelfBooleanEvent,
} from "./events";
import { indentBlock } from "@/generation/utils";
import { type ThreeJsGenerationCtx } from "./shared";
import {
  generateDeclarationSystems,
  generateExecutableSystems,
  generateSystem,
  hasRepeatedRenderStatements,
  isQueryManagedMotionStatement,
} from "./systems";
import { generateStateStorage } from "./state";
import {
  resolveCanonicalNumericStateStorage,
  resolveCanonicalNumericStateStorageByName,
} from "./state";
import { lower3DStatements } from "@/three-d/lowering/statements";
import type { Lowered3DStatement } from "@/three-d/lowering/types";
import { buildVec3Axis } from "./expressions";
import { getVisualStatements } from "@/three-d/lowering/entity";

export type EntityInstantiationRegistrationSink = {
  declarationInvocation(line: string): void;
  dragBooleanFlag(line: string): void;
  dragHandlers(line: string): void;
  overlapLifecycle(line: string): void;
  touchBlock(line: string): void;
  touchHandler(line: string): void;
  updateHandler(line: string): void;
};

export type EntityInstantiationOptions = {
  createChildCtx(child: Entity, ctx: ThreeJsGenerationCtx): ThreeJsGenerationCtx;
  governedOverlapFlags: Set<string>;
  includeDeclarationSystems: boolean;
  registrations: EntityInstantiationRegistrationSink;
  resolveChildBinding(child: Entity, ctx: ThreeJsGenerationCtx): string;
};

export function buildEntityInstantiation(
  entity: Entity,
  ctx: ThreeJsGenerationCtx,
  binding: string,
  parentBinding: string | undefined,
  options: EntityInstantiationOptions,
): string {
  const resolvedEntityBindings = ctx.resolvedEntityBindings ?? new WeakMap<Entity, string>();
  resolvedEntityBindings.set(entity, binding);
  const resolvedStateBindings = ctx.resolvedStateBindings ?? new WeakMap<Entity, string>();
  const stateBinding =
    ctx.currentStateBinding ?? resolvedStateBindings.get(entity) ?? `${binding}_state`;
  resolvedStateBindings.set(entity, stateBinding);
  const resolvedStateStringsBindings =
    ctx.resolvedStateStringsBindings ?? new WeakMap<Entity, string>();
  const stateStringsBinding =
    ctx.currentStateStringsBinding ??
    resolvedStateStringsBindings.get(entity) ??
    `${binding}_state_strings`;
  resolvedStateStringsBindings.set(entity, stateStringsBinding);

  const localCtx: ThreeJsGenerationCtx = {
    ...ctx,
    entity,
    currentEntityBinding: binding,
    currentRenderStatementId: ctx.currentRenderStatementId ?? { value: 0 },
    resolvedEntityBindings,
    localBindings: new Map(ctx.localBindings),
    loweredEntity: ctx.loweredProgram?.entities.get(entity),
    repeatLocalBindings: [...(ctx.repeatLocalBindings ?? [])],
    currentStateBinding: stateBinding,
    resolvedStateBindings,
    currentStateStringsBinding: stateStringsBinding,
    resolvedStateStringsBindings,
  };

  const lines: string[] = [];
  lines.push(
    `const ${binding} = __createRuntimeEntity(${buildEntityObject(entity, localCtx)}${parentBinding ? `, ${parentBinding}` : ""});`,
  );
  if (entity.name) {
    lines.push(`__setDebugEntityName(${binding}, ${JSON.stringify(entity.name)});`);
  }

  if ((entity.states?.length ?? 0) > 0) {
    lines.push(generateStateStorage(entity, binding, localCtx));
  }

  for (const component of entity.components ?? []) {
    const generated = generateComponent(binding, component, localCtx);
    if (generated) {
      lines.push(generated);
    }
  }

  let hasOverlapLifecycle = false;
  const consumedOverlapLifecycleEvents = new Set<number>();
  const overlapLifecycleOmittedStatements = new Map<number, Set<number>>();
  for (let index = 0; index < (entity.events?.length ?? 0); index += 1) {
    const event = entity.events[index];
    const enterMatch = matchOverlapBooleanFlagEnterEvent(event, localCtx);
    if (!enterMatch) continue;

    const exitIndex = (entity.events ?? []).findIndex((candidate, candidateIndex) => {
      if (candidateIndex === index) return false;
      const exitMatch = matchOverlapBooleanFlagExitEvent(candidate, localCtx);
      return (
        exitMatch?.target === enterMatch.target && exitMatch.flagMember === enterMatch.flagMember
      );
    });
    if (exitIndex < 0) continue;

    const exitMatch = matchOverlapBooleanFlagExitEvent(entity.events?.[exitIndex], localCtx);
    if (!exitMatch) continue;

    hasOverlapLifecycle = true;
    options.governedOverlapFlags.add(`${binding}.${enterMatch.flagMember}`);
    const flagStore =
      resolveCanonicalNumericStateStorage(entity, enterMatch.flagMember, localCtx)?.store ??
      `${stateBinding}.${enterMatch.flagMember}`;
    const gateStore =
      resolveCanonicalNumericStateStorageByName(
        enterMatch.gateEntity,
        enterMatch.gateMember,
        localCtx,
      )?.store ?? `${enterMatch.gateEntity}_state.${enterMatch.gateMember}`;
    options.registrations.overlapLifecycle(
      `__registerOverlapBooleanFlag(${binding}, ${enterMatch.target}, ${flagStore}, ${binding}, { gateStore: ${gateStore}, gateIndex: ${enterMatch.gateEntity} });`,
    );
    overlapLifecycleOmittedStatements.set(index, new Set([enterMatch.statementIndex]));
    overlapLifecycleOmittedStatements.set(exitIndex, new Set([exitMatch.statementIndex]));
  }

  for (const event of entity.events ?? []) {
    const eventIndex = entity.events.indexOf(event);
    if (consumedOverlapLifecycleEvents.has(eventIndex)) {
      continue;
    }
    const omittedStatements = overlapLifecycleOmittedStatements.get(eventIndex);
    const registration = generateOverlapLifecycleRegistration(binding, event, localCtx, {
      omitStatementIndexes: omittedStatements,
    });
    if (registration) {
      hasOverlapLifecycle = true;
      options.registrations.overlapLifecycle(registration);
    } else if (omittedStatements?.size) {
      consumedOverlapLifecycleEvents.add(eventIndex);
    }
  }

  const overlapSystems = collectEntityOverlapSystems(localCtx);
  for (const overlapSystem of overlapSystems) {
    hasOverlapLifecycle = true;
    const callbackBody = overlapSystem.body
      .map((statement) =>
        generateSystem(binding, statement, {
          ...localCtx,
          localBindings: new Map(localCtx.localBindings),
        }),
      )
      .filter(Boolean)
      .join("\n");
    if (!callbackBody.trim()) {
      continue;
    }
    options.registrations.overlapLifecycle(
      `__registerOverlapWhile(${binding}, ${overlapSystem.target}, () => {\n${indentBlock(callbackBody)}\n});`,
    );
  }
  if (hasOverlapLifecycle) {
    lines.push(`addComponent(world, OverlapLifecycle, ${binding});`);
  }

  const motionSystems = collectEntityMotionSystems(localCtx);
  emitQueryManagedMotionComponents(lines, binding, motionSystems, localCtx);

  const updateBodies = [
    ...generateExecutableSystems(binding, entity.systems, localCtx, {
      excludeQueryManagedMotion: true,
      excludeQueryManagedTransfer: true,
    }),
  ];
  for (const component of entity.components ?? []) {
    const generated = buildDynamicComponentUpdateBody(binding, component, localCtx);
    if (generated) {
      updateBodies.push(generated);
    }
  }
  for (const event of entity.events ?? []) {
    const generated = generateUpdateEventBody(binding, event, localCtx);
    if (generated) {
      updateBodies.push(generated);
    }
  }
  if (updateBodies.length > 0) {
    lines.push(`addComponent(world, Updatable, ${binding});`);
    const updateBody = hasDynamicRepeatedRenderUpdate(entity, localCtx)
      ? [
          `__beginRepeatedRenderFrame(${binding});`,
          ...updateBodies,
          `__endRepeatedRenderFrame(${binding});`,
        ].join("\n")
      : updateBodies.join("\n");
    options.registrations.updateHandler(
      `__setEntityUpdate(${binding}, () => {\n${indentBlock(updateBody)}\n});`,
    );
  }

  const touchBodies: string[] = [];
  const dragStartBodies: string[] = [];
  const dragMoveBodies: string[] = [];
  const dragEndBodies: string[] = [];
  let hasPointerFollowDragMove = false;
  const explicitDragBinding = localCtx.loweredEntity?.interactions.dragSource?.draggingBindingName;
  const dragActiveMember = (() => {
    if (explicitDragBinding) {
      return explicitDragBinding;
    }
    const startMember = (entity.events ?? [])
      .map((event) => matchSelfDragBooleanStateEvent(event, localCtx, true))
      .find(Boolean);
    const endMember = (entity.events ?? [])
      .map((event) => matchSelfDragBooleanStateEvent(event, localCtx, false))
      .find(Boolean);
    return startMember && endMember && startMember === endMember ? startMember : undefined;
  })();
  for (const event of entity.events ?? []) {
    const touchGuard = matchTouchBlockedBySelfBooleanEvent(event, localCtx);
    if (touchGuard) {
      const blockStore =
        resolveCanonicalNumericStateStorage(entity, touchGuard.blockMember, localCtx)?.store ??
        `${stateBinding}.${touchGuard.blockMember}`;
      options.registrations.touchBlock(
        `__registerTouchBlock(${binding}, ${blockStore}, ${binding});`,
      );
    }
    const touchBody =
      (touchGuard ? generateTouchStartGuardedBody(binding, event, localCtx) : undefined) ??
      generateTouchStartEventBody(binding, event, localCtx);
    if (touchBody) {
      touchBodies.push(touchBody);
    }
    const dragStartBody = generateDragStartEventBody(
      binding,
      event,
      localCtx,
      dragActiveMember,
      options.governedOverlapFlags,
    );
    if (dragStartBody) {
      dragStartBodies.push(dragStartBody);
    }
    const dragMoveBody = generateDragMoveEventBody(binding, event, localCtx);
    if (isPointerFollowDragMoveEvent(event, localCtx)) {
      hasPointerFollowDragMove = true;
    } else if (dragMoveBody) {
      dragMoveBodies.push(dragMoveBody);
    }
    const dragEndBody = generateDragEndEventBody(
      binding,
      event,
      localCtx,
      dragActiveMember,
      options.governedOverlapFlags,
    );
    if (dragEndBody) {
      dragEndBodies.push(dragEndBody);
    }
  }
  if (touchBodies.length > 0) {
    lines.push(`addComponent(world, Touchable, ${binding});`);
    lines.push(`addComponent(world, TouchState, ${binding});`);
    options.registrations.touchHandler(
      `__registerTouchStartHandler(${binding}, (__event) => {\n${indentBlock(touchBodies.join("\n"))}\n});`,
    );
  }
  if (
    dragStartBodies.length > 0 ||
    hasPointerFollowDragMove ||
    dragMoveBodies.length > 0 ||
    dragEndBodies.length > 0
  ) {
    lines.push(`addComponent(world, Draggable, ${binding});`);
    lines.push(`addComponent(world, DragState, ${binding});`);
    if (hasPointerFollowDragMove) {
      lines.push(`addComponent(world, DragFollowPointer, ${binding});`);
    }
    if (dragActiveMember && !explicitDragBinding) {
      options.registrations.dragBooleanFlag(
        `__registerDragBooleanFlag(${binding}, ${stateBinding}.${dragActiveMember}, ${binding});`,
      );
    }
  }
  if (dragStartBodies.length > 0 || dragMoveBodies.length > 0 || dragEndBodies.length > 0) {
    options.registrations.dragHandlers(
      `__registerDragHandlers(${binding}, {\n${indentBlock(
        [
          dragStartBodies.length > 0
            ? `start: (__event) => {\n${indentBlock(indentBlock(dragStartBodies.join("\n")))}\n  },`
            : "",
          dragMoveBodies.length > 0
            ? `move: (__event) => {\n${indentBlock(indentBlock(dragMoveBodies.join("\n")))}\n  },`
            : "",
          dragEndBodies.length > 0
            ? `end: (__event) => {\n${indentBlock(indentBlock(dragEndBodies.join("\n")))}\n  },`
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
      )}\n});`,
    );
  }

  if (options.includeDeclarationSystems) {
    for (const declarationSystem of generateDeclarationSystems(binding, entity.systems, localCtx)) {
      options.registrations.declarationInvocation(declarationSystem);
    }
  }

  for (const child of entity.children ?? []) {
    const childBinding = options.resolveChildBinding(child, localCtx);
    const childCtx = options.createChildCtx(child, {
      ...localCtx,
      entity: child,
    });
    lines.push(buildEntityInstantiation(child, childCtx, childBinding, binding, options));
  }
  return lines.filter(Boolean).join("\n");
}

function collectEntityOverlapSystems(
  ctx: ThreeJsGenerationCtx,
): Extract<Lowered3DStatement, { kind: "whileOverlapping" }>[] {
  const lowered = ctx.loweredEntity;
  const visuals = getVisualStatements(ctx.entity);
  const executionSystems = lowered?.executionSystems ?? [
    ...lower3DStatements(ctx.entity.systems, ctx.entity),
    ...lower3DStatements(visuals, ctx.entity),
  ];
  const matches: Extract<Lowered3DStatement, { kind: "whileOverlapping" }>[] = [];
  const visit = (systems: readonly Lowered3DStatement[]) => {
    for (const system of systems) {
      if (system.kind === "whileOverlapping") {
        matches.push(system);
      }
      if (system.kind === "if") {
        visit(system.thenBranch);
        visit(system.elseBranch);
      }
    }
  };
  visit(executionSystems);
  return matches;
}

function hasDynamicRepeatedRenderUpdate(entity: Entity, ctx: ThreeJsGenerationCtx): boolean {
  const visuals = getVisualStatements(entity);
  if (
    hasRepeatedRenderStatements([
      ...lower3DStatements(entity.systems, entity),
      ...lower3DStatements(visuals, entity),
    ])
  ) {
    return true;
  }
  for (const event of entity.events ?? []) {
    if (event.$type !== "Update3DEvent") {
      continue;
    }
    if (hasRepeatedRenderStatements(lower3DStatements(event.callbacks ?? [], ctx.entity))) {
      return true;
    }
  }
  return false;
}

function collectEntityMotionSystems(
  ctx: ThreeJsGenerationCtx,
): Extract<Lowered3DStatement, { kind: "moveBy" | "rotateBy" }>[] {
  const lowered = ctx.loweredEntity;
  if (!lowered) {
    return [];
  }

  return [...lowered.executionSystems, ...lowered.declarationSystems].filter(
    isQueryManagedMotionStatement,
  );
}

function emitQueryManagedMotionComponents(
  lines: string[],
  binding: string,
  systems: Extract<Lowered3DStatement, { kind: "moveBy" | "rotateBy" }>[],
  ctx: ThreeJsGenerationCtx,
): void {
  const moveSystems = systems
    .filter((system) => system.kind === "moveBy")
    .map((system: Extract<Lowered3DStatement, { kind: "moveBy" }>) => ({
      mode: getMotionMode(system.by, ctx),
      system,
    }));
  const perFrameMoveSystems = moveSystems.filter(({ mode }) => mode === "perFrame");
  if (perFrameMoveSystems.length > 0) {
    lines.push(`addComponent(world, LinearMotion, ${binding});`);
    lines.push(
      `LinearMotion.x[${binding}] = ${perFrameMoveSystems.map(({ system }) => `(${buildVec3Axis(system.by, "x", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `LinearMotion.y[${binding}] = ${perFrameMoveSystems.map(({ system }) => `(${buildVec3Axis(system.by, "y", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `LinearMotion.z[${binding}] = ${perFrameMoveSystems.map(({ system }) => `(${buildVec3Axis(system.by, "z", ctx)})`).join(" + ")};`,
    );
  }
  const deltaMoveSystems = moveSystems.filter(({ mode }) => mode === "delta");
  if (deltaMoveSystems.length > 0) {
    lines.push(`addComponent(world, LinearVelocity, ${binding});`);
    lines.push(
      `LinearVelocity.x[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "x", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `LinearVelocity.y[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "y", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `LinearVelocity.z[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "z", ctx)})`).join(" + ")};`,
    );
  }

  const rotateSystems = systems
    .filter((system) => system.kind === "rotateBy")
    .map((system: Extract<Lowered3DStatement, { kind: "rotateBy" }>) => ({
      mode: getMotionMode(system.by, ctx),
      system,
    }));
  const perFrameRotateSystems = rotateSystems.filter(({ mode }) => mode === "perFrame");
  if (perFrameRotateSystems.length > 0) {
    lines.push(`addComponent(world, AngularMotion, ${binding});`);
    lines.push(
      `AngularMotion.x[${binding}] = ${perFrameRotateSystems.map(({ system }) => `(${buildVec3Axis(system.by, "x", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `AngularMotion.y[${binding}] = ${perFrameRotateSystems.map(({ system }) => `(${buildVec3Axis(system.by, "y", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `AngularMotion.z[${binding}] = ${perFrameRotateSystems.map(({ system }) => `(${buildVec3Axis(system.by, "z", ctx)})`).join(" + ")};`,
    );
  }
  const deltaRotateSystems = rotateSystems.filter(({ mode }) => mode === "delta");
  if (deltaRotateSystems.length > 0) {
    lines.push(`addComponent(world, AngularVelocity, ${binding});`);
    lines.push(
      `AngularVelocity.x[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "x", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `AngularVelocity.y[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "y", ctx)})`).join(" + ")};`,
    );
    lines.push(
      `AngularVelocity.z[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${extractDeltaFactor(system.by, "z", ctx)})`).join(" + ")};`,
    );
  }
}

function getMotionMode(
  expr:
    | Extract<Lowered3DStatement, { kind: "moveBy" }>["by"]
    | Extract<Lowered3DStatement, { kind: "rotateBy" }>["by"],
  ctx: ThreeJsGenerationCtx,
): "delta" | "perFrame" {
  return classifyMotionExpression(expr, ctx);
}

function extractDeltaFactor(
  expr:
    | Extract<Lowered3DStatement, { kind: "moveBy" }>["by"]
    | Extract<Lowered3DStatement, { kind: "rotateBy" }>["by"],
  axis: "x" | "y" | "z",
  ctx: ThreeJsGenerationCtx,
): string {
  return stripDtFactor(buildVec3Axis(expr, axis, ctx));
}

function stripDtFactor(expression: string): string {
  return expression
    .replace(/__runtime\.world\.time\.delta\s*\*\s*/g, "")
    .replace(/\s*\*\s*__runtime\.world\.time\.delta/g, "");
}

function classifyMotionExpression(
  expr:
    | Extract<Lowered3DStatement, { kind: "moveBy" }>["by"]
    | Extract<Lowered3DStatement, { kind: "rotateBy" }>["by"],
  ctx: ThreeJsGenerationCtx,
): "delta" | "perFrame" {
  const axes = ["x", "y", "z"].map((axis) => buildVec3Axis(expr, axis as "x" | "y" | "z", ctx));
  return axes.some((axis) => axis.includes("__runtime.world.time.delta")) ? "delta" : "perFrame";
}
