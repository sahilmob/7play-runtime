import type { AstNode } from "langium";
import {
  isProgram3D,
  type Component,
  type Entity,
  type ModelComponent,
  type Program,
  type SoundControllerSystem,
} from "@/generated/ast";
import { findProgram } from "@/services/find-program";
import { walkAst } from "@/validation/validation-utils";

export type NamedEntity = Entity & { name: string };

export type Lowered3DPrimitive = {
  sources: ModelComponent[];
};

export type Lowered3DEntity = {
  accessProperties: string[];
  entity: Entity;
  hasPointerTargetEvents: boolean;
  hasPos: boolean;
  hasRotate: boolean;
  hasScale: boolean;
  interactionHelperSources: Component[];
  model?: Lowered3DPrimitive;
};

export type ThreeJsRuntimeFeatures = {
  drag: boolean;
  models: boolean;
  overlap: boolean;
  sound: boolean;
  touch: boolean;
};

export type ProgramAnalysis3D = {
  entities: WeakMap<Entity, Lowered3DEntity>;
  features: ThreeJsRuntimeFeatures;
  namedEntities: NamedEntity[];
  program: Program;
  soundControllers: SoundControllerSystem[];
};

export type Lowered3DProgram = ProgramAnalysis3D;

const THREE_D_VEC3_PROPERTIES = ["pos", "rotate", "scale"] as const;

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
    drag: false,
    models: isProgram3D(program) && (program.models?.items.length ?? 0) > 0,
    overlap: false,
    sound: false,
    touch: false,
  };

  const visit = (entity: Entity) => {
    entities.set(entity, lower3DEntityStandalone(entity));
    if (entity.name) namedEntities.push(entity as NamedEntity);
    for (const system of entity.systems) {
      switch (system.$type) {
        case "SoundControllerSystem":
          soundControllers.push(system as SoundControllerSystem);
          features.sound = true;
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
      }
    }

    for (const child of entity.children) {
      visit(child);
    }
  };

  visit(program.root);

  walkOverlaps(program.root, () => {
    features.overlap = true;
  });

  const analysis = {
    entities,
    features,
    namedEntities,
    program,
    soundControllers,
  };
  const register = (entity: Entity) => {
    analyzed3DEntities.set(entity, analysis);
    for (const child of entity.children) {
      register(child);
    }
  };
  register(program.root);
  return analysis;
}

function lower3DEntityStandalone(entity: Entity): Lowered3DEntity {
  const interactionHelperSources: Component[] = [];
  const modelSources: ModelComponent[] = [];
  let hasPointerTargetEvents = false;
  let hasPos = false;
  let hasRotate = false;
  let hasScale = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "DraggableComponent":
      case "DroppableComponent":
      case "GoalZoneComponent":
        interactionHelperSources.push(component);
        break;
      case "ModelComponent":
        modelSources.push(component as ModelComponent);
        break;
      case "Pos3DComponent":
        hasPos = true;
        break;
      case "Rotate3DComponent":
        hasRotate = true;
        break;
      case "Scale3DComponent":
        hasScale = true;
        break;
    }
  }

  for (const event of entity.events) {
    switch (event.$type) {
      case "TouchStart3DEvent":
      case "DragStart3DEvent":
      case "DragMove3DEvent":
      case "DragEnd3DEvent":
        hasPointerTargetEvents = true;
        break;
    }
  }

  return {
    accessProperties: build3DAccessProperties({
      hasPos,
      hasRotate,
      hasScale,
    }),
    entity,
    hasPointerTargetEvents,
    hasPos,
    hasRotate,
    hasScale,
    interactionHelperSources,
    model: modelSources.length > 0 ? { sources: modelSources } : undefined,
  };
}

function build3DAccessProperties(flags: {
  hasPos: boolean;
  hasRotate: boolean;
  hasScale: boolean;
}): string[] {
  const properties: string[] = [];
  if (flags.hasPos) properties.push("pos");
  if (flags.hasRotate) properties.push("rotate");
  if (flags.hasScale) properties.push("scale");
  return properties;
}

export function is3DVectorAccessProperty(name: string | undefined): boolean {
  return name !== undefined && (THREE_D_VEC3_PROPERTIES as readonly string[]).includes(name);
}

function walkOverlaps(entity: Entity, onOverlap: () => void): void {
  walkAst(entity, (node) => {
    if (node.$type === "OverlapExpr") {
      onOverlap();
    }
  });
}
