import { isSpawnAt3D, isSpawnGrid3D, isSpawnRing3D, type Entity } from "@/generated/ast";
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
  matchSelfDragBooleanStateEvent,
  matchTouchBlockedBySelfBooleanEvent,
  matchOverlapBooleanFlagEnterEvent,
  matchOverlapBooleanFlagExitEvent,
  matchOverlapQueuedTransferEvent,
} from "./events";
import {
  createRootCtx,
  getEntityBinding,
  type ThreeJsGenerationCtx,
  type ThreeJsGenerationState,
} from "./shared";
import {
  generateDeclarationSystems,
  generateExecutableSystems,
  isQueryManagedMotionStatement,
  isQueryManagedProgressionStatement,
  isQueryManagedTransferStatement,
} from "./systems";
import { indentBlock } from "@/generation/utils";
import { generateStateStorage } from "./state";
import {
  resolveCanonicalNumericStateStorage,
  resolveCanonicalNumericStateStorageByName,
} from "./state";
import { lower3DStatements } from "@/three-d/lowering/statements";
import { buildScalarExpression, buildVec3Axis } from "./expressions";
import type { Lowered3DStatement } from "@/three-d/lowering/types";

export function generateEntity(
  entity: Entity,
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
  binding: string,
  parentBinding?: string,
): string {
  const resolvedEntityBindings = ctx.resolvedEntityBindings ?? new WeakMap<Entity, string>();
  resolvedEntityBindings.set(entity, binding);
  const resolvedStateBindings = ctx.resolvedStateBindings ?? new WeakMap<Entity, string>();
  const stateBinding = ctx.currentStateBinding ?? `${binding}_state`;
  resolvedStateBindings.set(entity, stateBinding);
  const resolvedStateStringsBindings =
    ctx.resolvedStateStringsBindings ?? new WeakMap<Entity, string>();
  const stateStringsBinding = ctx.currentStateStringsBinding ?? `${binding}_state_strings`;
  resolvedStateStringsBindings.set(entity, stateStringsBinding);
  const localCtx: ThreeJsGenerationCtx = {
    entity,
    currentEntityBinding: binding,
    resolvedEntityBindings,
    localBindings: new Map(ctx.localBindings),
    loweredEntity: ctx.loweredProgram?.entities.get(entity),
    loweredProgram: ctx.loweredProgram,
    currentStateBinding: stateBinding,
    resolvedStateBindings,
    currentStateStringsBinding: stateStringsBinding,
    resolvedStateStringsBindings,
  };
  const lines: string[] = [];
  lines.push(
    `const ${binding} = __createRuntimeEntity(${buildEntityObject(entity, localCtx)}${parentBinding ? `, ${parentBinding}` : ""});`,
  );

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
    state.overlapBooleanGovernedFlags.add(`${binding}.${enterMatch.flagMember}`);
    const flagStore =
      resolveCanonicalNumericStateStorage(entity, enterMatch.flagMember, localCtx)?.store ??
      `${stateBinding}.${enterMatch.flagMember}`;
    const gateStore =
      resolveCanonicalNumericStateStorageByName(
        enterMatch.gateEntity,
        enterMatch.gateMember,
        localCtx,
      )?.store ?? `${enterMatch.gateEntity}_state.${enterMatch.gateMember}`;
    state.overlapBooleanFlagRegistrations.push(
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
    const queuedTransfer = matchOverlapQueuedTransferEvent(event, localCtx, {
      omitStatementIndexes: omittedStatements,
    });
    if (queuedTransfer) {
      hasOverlapLifecycle = true;
      const mergedOmitted = new Set(omittedStatements ?? []);
      mergedOmitted.add(queuedTransfer.statementIndex);
      overlapLifecycleOmittedStatements.set(eventIndex, mergedOmitted);
      const gateStore =
        queuedTransfer.gateEntity && queuedTransfer.gateMember
          ? (resolveCanonicalNumericStateStorageByName(
              queuedTransfer.gateEntity,
              queuedTransfer.gateMember,
              localCtx,
            )?.store ?? `${queuedTransfer.gateEntity}_state.${queuedTransfer.gateMember}`)
          : undefined;
      const blockStore = queuedTransfer.blockSelfMember
        ? (resolveCanonicalNumericStateStorage(entity, queuedTransfer.blockSelfMember, localCtx)
            ?.store ?? `${stateBinding}.${queuedTransfer.blockSelfMember}`)
        : undefined;
      const queueStore =
        queuedTransfer.system.kind === "collectInto"
          ? "__CollectSource.queued"
          : "__DepositBuild.queued";
      state.overlapQueueRegistrations.push(
        `__registerOverlapQueue(${binding}, ${queuedTransfer.target}, ${queueStore}, ${binding}, {${[
          gateStore ? ` gateStore: ${gateStore}, gateIndex: ${queuedTransfer.gateEntity}` : "",
          blockStore ? ` blockStore: ${blockStore}, blockIndex: ${binding}` : "",
        ]
          .filter(Boolean)
          .join(",")} });`,
      );
    }
    const registration = generateOverlapLifecycleRegistration(binding, event, localCtx, {
      omitStatementIndexes: overlapLifecycleOmittedStatements.get(eventIndex),
    });
    if (registration) {
      hasOverlapLifecycle = true;
      state.overlapLifecycleRegistrations.push(registration);
    } else if (omittedStatements?.size) {
      consumedOverlapLifecycleEvents.add(eventIndex);
    }
  }
  if (hasOverlapLifecycle) {
    lines.push(`addComponent(world, OverlapLifecycle, ${binding});`);
  }

  const progressionSystems = (localCtx.loweredEntity?.executionSystems ?? []).filter(
    isQueryManagedProgressionStatement,
  );
  if (progressionSystems.length > 0) {
    const buildZoneBindings = localCtx.loweredEntity?.interactions.buildZone;
    lines.push(`addComponent(world, __ProgressionBuildZone, ${binding});`);
    const unlockTargetStores = Object.fromEntries(
      progressionSystems
        .filter((system) => system.kind === "unlockOnComplete")
        .map((system) => {
          const store =
            resolveCanonicalNumericStateStorageByName(system.target, system.targetBinding, localCtx)
              ?.store ?? `${system.target}_state.${system.targetBinding}`;
          return [system.target, store];
        }),
    );
    state.progressionRules.push({
      completeStore: buildZoneBindings?.completeBindingName
        ? (resolveCanonicalNumericStateStorage(
            entity,
            buildZoneBindings.completeBindingName,
            localCtx,
          )?.store ?? `${stateBinding}.${buildZoneBindings.completeBindingName}`)
        : `${stateBinding}.complete`,
      entityBinding: binding,
      goalStore: buildZoneBindings?.goalBindingName
        ? (resolveCanonicalNumericStateStorage(entity, buildZoneBindings.goalBindingName, localCtx)
            ?.store ?? `${stateBinding}.${buildZoneBindings.goalBindingName}`)
        : `${stateBinding}.goal`,
      progressStore: buildZoneBindings?.progressBindingName
        ? (resolveCanonicalNumericStateStorage(
            entity,
            buildZoneBindings.progressBindingName,
            localCtx,
          )?.store ?? `${stateBinding}.${buildZoneBindings.progressBindingName}`)
        : `${stateBinding}.progress`,
      stateBinding,
      unlockTargetStores,
      systems: progressionSystems,
    });
  }

  const transferSystems = collectEntityTransferSystems(entity);
  const motionSystems = collectEntityMotionSystems(localCtx);
  emitQueryManagedMotionComponents(lines, binding, motionSystems, localCtx);
  const collectRule = transferSystems.find((system) => system.kind === "collectInto");
  if (collectRule) {
    lines.push(`addComponent(world, __CollectSource, ${binding});`);
    lines.push(`__CollectSource.queued[${binding}] = 0;`);
    state.collectRules.push({
      amountStore: collectRule.amountBinding
        ? (resolveCanonicalNumericStateStorageByName(
            collectRule.worker,
            collectRule.amountBinding,
            localCtx,
          )?.store ?? `${collectRule.worker}_state.${collectRule.amountBinding}`)
        : undefined,
      capacityStore:
        resolveCanonicalNumericStateStorageByName(
          collectRule.worker,
          collectRule.capacityBinding,
          localCtx,
        )?.store ?? `${collectRule.worker}_state.${collectRule.capacityBinding}`,
      carriedStore:
        resolveCanonicalNumericStateStorageByName(
          collectRule.worker,
          collectRule.carriedBinding,
          localCtx,
        )?.store ?? `${collectRule.worker}_state.${collectRule.carriedBinding}`,
      entityBinding: binding,
      stateBinding,
      stockStore:
        resolveCanonicalNumericStateStorage(entity, collectRule.stockBinding, localCtx)?.store ??
        `${stateBinding}.${collectRule.stockBinding}`,
      system: collectRule,
    });
  }
  if (
    localCtx.loweredEntity?.interactions.sourceZone?.regrowAmount !== undefined &&
    localCtx.loweredEntity?.interactions.sourceZone?.regrowDelay !== undefined
  ) {
    lines.push(`addComponent(world, SourceRegrowthState, ${binding});`);
    lines.push(
      `SourceRegrowthState.amount[${binding}] = ${localCtx.loweredEntity.interactions.sourceZone.regrowAmount};`,
    );
    lines.push(
      `SourceRegrowthState.delay[${binding}] = ${localCtx.loweredEntity.interactions.sourceZone.regrowDelay};`,
    );
    lines.push(`SourceRegrowthState.timer[${binding}] = 0;`);
    lines.push(`SourceRegrowthState.depleted[${binding}] = 0;`);
  }
  const depositRule = transferSystems.find((system) => system.kind === "depositInto");
  if (depositRule) {
    lines.push(`addComponent(world, __DepositBuild, ${binding});`);
    lines.push(`__DepositBuild.queued[${binding}] = 0;`);
    state.depositRules.push({
      carriedStore:
        resolveCanonicalNumericStateStorageByName(
          depositRule.worker,
          depositRule.carriedBinding,
          localCtx,
        )?.store ?? `${depositRule.worker}_state.${depositRule.carriedBinding}`,
      entityBinding: binding,
      goalStore:
        resolveCanonicalNumericStateStorage(entity, depositRule.goalBinding, localCtx)?.store ??
        `${stateBinding}.${depositRule.goalBinding}`,
      progressStore:
        resolveCanonicalNumericStateStorage(entity, depositRule.progressBinding, localCtx)?.store ??
        `${stateBinding}.${depositRule.progressBinding}`,
      stateBinding,
      system: depositRule,
    });
  }

  const updateBodies = [
    ...generateExecutableSystems(binding, entity.systems, localCtx, {
      excludeQueryManagedMotion: true,
      excludeQueryManagedProgression: true,
      excludeQueryManagedTransfer: false,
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
    state.updateHandlerRegistrations.push(
      `__setEntityUpdate(${binding}, () => {\n${indentBlock(updateBodies.join("\n"))}\n});`,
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
      state.touchBlockRegistrations.push(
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
      state.overlapBooleanGovernedFlags,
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
      state.overlapBooleanGovernedFlags,
    );
    if (dragEndBody) {
      dragEndBodies.push(dragEndBody);
    }
  }
  if (touchBodies.length > 0) {
    lines.push(`addComponent(world, Touchable, ${binding});`);
    lines.push(`addComponent(world, TouchState, ${binding});`);
    state.touchHandlerRegistrations.push(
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
      state.dragBooleanFlagRegistrations.push(
        `__registerDragBooleanFlag(${binding}, ${stateBinding}.${dragActiveMember}, ${binding});`,
      );
    }
  }
  if (dragStartBodies.length > 0 || dragMoveBodies.length > 0 || dragEndBodies.length > 0) {
    state.dragStartHandlerRegistrations.push(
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

  lines.push(...generateDeclarationSystems(binding, entity.systems, localCtx));

  for (const child of entity.children ?? []) {
    const childBinding = ctx.bindingPrefix
      ? `${ctx.bindingPrefix}_${getEntityBinding(child)}`
      : getEntityBinding(child);
    lines.push(
      generateEntity(
        child,
        {
          ...createRootCtx(child, ctx.loweredProgram),
          bindingPrefix: ctx.bindingPrefix,
          resolvedEntityBindings,
          resolvedStateBindings,
          resolvedStateStringsBindings,
        },
        state,
        childBinding,
        binding,
      ),
    );
  }

  emitDeferredSpawnInvocations(entity as Entity & { spawns?: unknown[] }, localCtx, state);

  return lines.filter(Boolean).join("\n");
}

function emitDeferredSpawnInvocations(
  entity: Entity & { spawns?: unknown[] },
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
): void {
  const parentBinding = ctx.currentEntityBinding;
  if (!parentBinding) {
    return;
  }
  for (const spawn of entity.spawns ?? []) {
    const spawnGroup = state.spawnGroupIndex++;
    if (isSpawnAt3D(spawn)) {
      const prefab = spawn.prefab.ref;
      if (!prefab) continue;
      const instanceBinding = `__spawn_${parentBinding}_${spawn.prefab.$refText}_${spawnGroup}`;
      state.deferredSpawnInvocations.push(
        [
          generateSpawnedPrefabInstance(prefab, instanceBinding, parentBinding, ctx, state),
          buildSpawnOffsetLines(instanceBinding, spawn.position, ctx),
        ].join("\n"),
      );
      continue;
    }
    if (isSpawnRing3D(spawn)) {
      const prefab = spawn.prefab.ref;
      if (!prefab) continue;
      for (let index = 0; index < Math.max(1, Math.floor(spawn.count)); index += 1) {
        const angle =
          (((spawn.startAngle ?? 0) + (index / Math.max(1, Math.floor(spawn.count))) * 360) *
            Math.PI) /
          180;
        const instanceBinding = `__spawn_${parentBinding}_${spawn.prefab.$refText}_${spawnGroup}_${index}`;
        state.deferredSpawnInvocations.push(
          [
            generateSpawnedPrefabInstance(prefab, instanceBinding, parentBinding, ctx, state),
            `Position.x[${instanceBinding}] += (${buildVec3Axis(spawn.center, "x", ctx)}) + Math.cos(${angle}) * (${buildScalarExpression(spawn.radius, ctx)});`,
            `Position.y[${instanceBinding}] += (${buildVec3Axis(spawn.center, "y", ctx)});`,
            `Position.z[${instanceBinding}] += (${buildVec3Axis(spawn.center, "z", ctx)}) + Math.sin(${angle}) * (${buildScalarExpression(spawn.radius, ctx)});`,
          ].join("\n"),
        );
      }
      continue;
    }
    if (isSpawnGrid3D(spawn)) {
      const prefab = spawn.prefab.ref;
      if (!prefab) continue;
      for (let row = 0; row < Math.max(1, Math.floor(spawn.rows)); row += 1) {
        for (let col = 0; col < Math.max(1, Math.floor(spawn.cols)); col += 1) {
          const instanceBinding = `__spawn_${parentBinding}_${spawn.prefab.$refText}_${spawnGroup}_${row}_${col}`;
          const stepX = buildVec3Axis(spawn.step, "x", ctx);
          const stepY = buildVec3Axis(spawn.step, "y", ctx);
          const stepZ = buildVec3Axis(spawn.step, "z", ctx);
          state.deferredSpawnInvocations.push(
            [
              generateSpawnedPrefabInstance(prefab, instanceBinding, parentBinding, ctx, state),
              `Position.x[${instanceBinding}] += (${buildVec3Axis(spawn.origin, "x", ctx)}) + ${col} * ((${stepX}) !== 0 ? (${stepX}) : (${stepZ}));`,
              `Position.y[${instanceBinding}] += (${buildVec3Axis(spawn.origin, "y", ctx)}) + ${row} * (${stepY});`,
              `Position.z[${instanceBinding}] += (${buildVec3Axis(spawn.origin, "z", ctx)}) + ${row} * ((${stepZ}) !== 0 ? (${stepZ}) : (${stepX}));`,
            ].join("\n"),
          );
        }
      }
    }
  }
}

function generateSpawnedPrefabInstance(
  prefab: Entity,
  binding: string,
  parentBinding: string,
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
): string {
  return generateEntity(
    prefab,
    {
      ...createRootCtx(prefab, ctx.loweredProgram),
      bindingPrefix: binding,
      resolvedEntityBindings: ctx.resolvedEntityBindings,
      resolvedStateBindings: ctx.resolvedStateBindings,
      resolvedStateStringsBindings: ctx.resolvedStateStringsBindings,
    },
    state,
    binding,
    parentBinding,
  );
}

function buildSpawnOffsetLines(
  instanceBinding: string,
  position: import("@/generated/ast").Vec3Expr,
  ctx: ThreeJsGenerationCtx,
): string {
  return [
    `Position.x[${instanceBinding}] += ${buildVec3Axis(position, "x", ctx)};`,
    `Position.y[${instanceBinding}] += ${buildVec3Axis(position, "y", ctx)};`,
    `Position.z[${instanceBinding}] += ${buildVec3Axis(position, "z", ctx)};`,
  ].join("\n");
}

function collectEntityTransferSystems(
  entity: Entity,
): Extract<Lowered3DStatement, { kind: "collectInto" | "depositInto" }>[] {
  const matches: Extract<Lowered3DStatement, { kind: "collectInto" | "depositInto" }>[] = [];
  const visit = (systems: readonly Lowered3DStatement[]) => {
    for (const system of systems) {
      if (isQueryManagedTransferStatement(system)) {
        matches.push(system);
      }
      if (system.kind === "if") {
        visit(system.thenBranch);
        visit(system.elseBranch);
      }
    }
  };

  visit(lower3DStatements(entity.systems, entity));
  for (const event of entity.events ?? []) {
    visit(lower3DStatements(event.callbacks ?? [], entity));
  }
  return matches;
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
    .map((system) => ({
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
      `LinearVelocity.x[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "x", ctx))})`).join(" + ")};`,
    );
    lines.push(
      `LinearVelocity.y[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "y", ctx))})`).join(" + ")};`,
    );
    lines.push(
      `LinearVelocity.z[${binding}] = ${deltaMoveSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "z", ctx))})`).join(" + ")};`,
    );
  }

  const rotateSystems = systems
    .filter((system) => system.kind === "rotateBy")
    .map((system) => ({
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
      `AngularVelocity.x[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "x", ctx))})`).join(" + ")};`,
    );
    lines.push(
      `AngularVelocity.y[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "y", ctx))})`).join(" + ")};`,
    );
    lines.push(
      `AngularVelocity.z[${binding}] = ${deltaRotateSystems.map(({ system }) => `(${stripDtFactor(buildVec3Axis(system.by, "z", ctx))})`).join(" + ")};`,
    );
  }
}

function stripDtFactor(expression: string): string {
  return expression
    .replace(/__runtime\.world\.time\.delta\s*\*\s*/g, "")
    .replace(/\s*\*\s*__runtime\.world\.time\.delta/g, "");
}

function getMotionMode(
  by: Extract<Lowered3DStatement, { kind: "moveBy" | "rotateBy" }>["by"],
  ctx: ThreeJsGenerationCtx,
): "delta" | "perFrame" {
  const axes = ["x", "y", "z"].map((axis) => buildVec3Axis(by, axis as "x" | "y" | "z", ctx));
  return axes.some((axis) => axis.includes("__runtime.world.time.delta")) ? "delta" : "perFrame";
}
