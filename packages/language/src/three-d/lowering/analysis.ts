import type { AstNode } from "langium";
import {
  type Statement,
  isTintComponent,
  isProgram3D,
  type Entity,
  type Prefab3D,
  type Program,
  type SoundControllerSystem,
} from "@/generated/ast";
import { findProgram } from "@/services/find-program";
import { getVisualStatements, lower3DEntityStandalone } from "@/three-d/lowering/entity";
import type {
  Lowered3DEntity,
  Lowered3DProgram,
  NamedEntity,
  ProgramAnalysis3D,
  ThreeJsRuntimeFeatures,
} from "@/three-d/lowering/types";
import { walkAst } from "@/validation/validation-utils";

const analyzed3DPrograms = new WeakMap<Program, ProgramAnalysis3D>();
const analyzed3DEntities = new WeakMap<Entity, ProgramAnalysis3D>();

export function lower3DEntity(entity: Entity): Lowered3DEntity {
  const analysis = analyzed3DEntities.get(entity);
  if (analysis) {
    return analysis.entities.get(entity)!;
  }
  return lower3DEntityStandalone(entity);
}

export function getLowered3DProgram(node: Entity): Lowered3DProgram {
  return analyzed3DEntities.get(node) ?? analyze3DProgram(requireProgram(node));
}

export function lower3DProgram(program: Program): Lowered3DProgram {
  return analyze3DProgram(program);
}

export function analyze3DProgram(program: Program): ProgramAnalysis3D {
  let analysis = analyzed3DPrograms.get(program);
  if (!analysis) {
    analysis = build3DProgramAnalysis(program);
    analyzed3DPrograms.set(program, analysis);
  }
  return analysis;
}

export function analyze3DNode(node: Entity): ProgramAnalysis3D {
  return analyze3DProgram(requireProgram(node));
}

export function analyze3DAstNode(node: AstNode): ProgramAnalysis3D | undefined {
  const program = findProgram(node);
  return program ? analyze3DProgram(program) : undefined;
}

function requireProgram(node: Entity): Program {
  const program = findProgram(node);
  if (!program) {
    throw new Error("Expected entity to belong to a program.");
  }
  return program;
}

function build3DProgramAnalysis(program: Program): ProgramAnalysis3D {
  const entities = new WeakMap<Entity, Lowered3DEntity>();
  const namedEntities: NamedEntity[] = [];
  const soundControllers: SoundControllerSystem[] = [];
  const features: ThreeJsRuntimeFeatures = {
    animation: false,
    drag: false,
    joystick: false,
    models: isProgram3D(program) && (program.models?.items.length ?? 0) > 0,
    overlap: false,
    repeatedRender: false,
    sound: false,
    stringState: false,
    tint: false,
    touch: false,
  };

  const visit = (entity: Entity | undefined, collectNamedEntities = true) => {
    if (!entity) {
      return;
    }
    entities.set(entity, lower3DEntityStandalone(entity));
    if (collectNamedEntities && entity.name) namedEntities.push(entity as NamedEntity);
    if (entities.get(entity)?.interactions.joystick) {
      features.joystick = true;
    }
    if (entities.get(entity)?.interactions.animation) {
      features.animation = true;
    }
    if ((entity.components ?? []).some((component) => isTintComponent(component))) {
      features.tint = true;
    }
    if ((entity.states ?? []).some((state) => state.$type === "StringStateBinding")) {
      features.stringState = true;
    }
    if (((entity as Entity & { spawns?: unknown[] }).spawns?.length ?? 0) > 0) {
      features.repeatedRender = true;
    }

    for (const system of entity.systems) {
      switch (system.$type) {
        case "SoundControllerSystem":
          soundControllers.push(system as SoundControllerSystem);
          features.sound = true;
          break;
        case "WhileOverlappingSystem":
          features.overlap = true;
          break;
        case "PlaySoundOnceSystem":
        case "PauseSoundSystem":
        case "ResumeSoundSystem":
        case "ToggleSoundSystem":
        case "SetVolumeSystem":
          features.sound = true;
          break;
      }
    }
    if (containsRepeatedRenderSystem(entity.systems)) {
      features.repeatedRender = true;
    }
    if (containsTintRenderOverride(entity.systems)) {
      features.tint = true;
    }
    if (containsRepeatedRenderSystem(getVisualStatements(entity))) {
      features.repeatedRender = true;
    }
    if (containsTintRenderOverride(getVisualStatements(entity))) {
      features.tint = true;
    }

    for (const event of entity.events) {
      switch (event.$type) {
        case "TouchStart3DEvent":
          features.touch = true;
          break;
        case "DragStart3DEvent":
        case "DragMove3DEvent":
        case "DragEnd3DEvent":
          features.drag = true;
          break;
        case "Enter3DEvent":
        case "Exit3DEvent":
          features.overlap = true;
          break;
      }
      if (containsRepeatedRenderSystem(event.callbacks)) {
        features.repeatedRender = true;
      }
      if (containsTintRenderOverride(event.callbacks)) {
        features.tint = true;
      }
    }

    for (const child of entity.children) {
      visit(child, collectNamedEntities);
    }
  };

  visit(program.root);
  if (isProgram3D(program)) {
    for (const prefab of program.prefabs?.items ?? []) {
      if (prefab) {
        visit(prefab as Prefab3D, false);
      }
    }
  }
  walkOverlaps(program.root, () => {
    features.overlap = true;
  });
  if (isProgram3D(program)) {
    for (const prefab of program.prefabs?.items ?? []) {
      if (prefab) {
        walkOverlaps(prefab, () => {
          features.overlap = true;
        });
      }
    }
  }

  const analysis = { entities, features, namedEntities, program, soundControllers };
  const register = (entity: Entity | undefined) => {
    if (!entity) {
      return;
    }
    analyzed3DEntities.set(entity, analysis);
    for (const child of entity.children) {
      register(child);
    }
  };
  register(program.root);
  if (isProgram3D(program)) {
    for (const prefab of program.prefabs?.items ?? []) {
      if (prefab) {
        register(prefab);
      }
    }
  }
  return analysis;
}

function walkOverlaps(entity: Entity | undefined, onOverlap: () => void): void {
  if (!entity) {
    return;
  }
  walkAst(entity, (node) => {
    if (node.$type === "OverlapExpr") {
      onOverlap();
    }
  });
}

function containsRepeatedRenderSystem(systems: readonly Statement[] | undefined): boolean {
  for (const system of systems ?? []) {
    if (system.$type === "RenderTemplate3DSystem") {
      return true;
    }
    if (system.$type === "IfSystem") {
      if (
        containsRepeatedRenderSystem(
          (system as Statement & { thenBranch?: Statement[] }).thenBranch,
        ) ||
        containsRepeatedRenderSystem(
          (system as Statement & { elseBranch?: Statement[] }).elseBranch,
        )
      ) {
        return true;
      }
      continue;
    }
    if (system.$type === "RepeatSystem" || system.$type === "RepeatEachSystem") {
      if (containsRepeatedRenderSystem((system as Statement & { body?: Statement[] }).body)) {
        return true;
      }
    }
  }
  return false;
}

function containsTintRenderOverride(systems: readonly Statement[] | undefined): boolean {
  for (const system of systems ?? []) {
    if (system.$type === "RenderTemplate3DSystem") {
      const overrides = (system as Statement & { overrides?: Array<{ $type: string }> }).overrides;
      if ((overrides ?? []).some((component) => component.$type === "TintComponent")) {
        return true;
      }
    }
    if (system.$type === "IfSystem") {
      if (
        containsTintRenderOverride(
          (system as Statement & { thenBranch?: Statement[] }).thenBranch,
        ) ||
        containsTintRenderOverride((system as Statement & { elseBranch?: Statement[] }).elseBranch)
      ) {
        return true;
      }
      continue;
    }
    if (system.$type === "RepeatSystem" || system.$type === "RepeatEachSystem") {
      if (containsTintRenderOverride((system as Statement & { body?: Statement[] }).body)) {
        return true;
      }
    }
  }
  return false;
}
