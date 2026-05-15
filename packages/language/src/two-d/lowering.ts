import type { AstNode } from "langium";
import {
  type Component,
  type Entity,
  type Event,
  type Program,
  type SoundControllerSystem,
} from "@/generated/ast";
import { findProgram } from "@/services/find-program";

export type NamedEntity = Entity & { name: string };

export type Lowered2DPrimitive = {
  sources: Component[];
};

export type Lowered2DEntity = {
  accessProperties: string[];
  area?: Lowered2DPrimitive;
  entity: Entity;
  hasDir: boolean;
  hasDragEvents: boolean;
  hasOpacity: boolean;
  hasPointerTargetEvents: boolean;
  hasPos: boolean;
  hasRect: boolean;
  hasRotate: boolean;
  hasShape: boolean;
  hasSpeed: boolean;
  hasVelocity: boolean;
};

export type ProgramAnalysis2D = {
  events: Event[];
  entities: WeakMap<Entity, Lowered2DEntity>;
  namedEntities: NamedEntity[];
  program: Program;
  soundControllers: SoundControllerSystem[];
};

export type Lowered2DProgram = ProgramAnalysis2D;

const TWO_D_VEC2_PROPERTIES = ["pos", "dir", "velocity"] as const;

const analyzed2DPrograms = new WeakMap<Program, ProgramAnalysis2D>();
const analyzed2DEntities = new WeakMap<Entity, ProgramAnalysis2D>();

export function lower2DEntity(entity: Entity): Lowered2DEntity {
  const analysis = analyzed2DEntities.get(entity);
  if (analysis) {
    return analysis.entities.get(entity)!;
  }
  return lower2DEntityStandalone(entity);
}

export function getLowered2DProgram(node: Entity): Lowered2DProgram {
  return analyzed2DEntities.get(node) ?? analyze2DProgram(requireProgram(node));
}

export function lower2DProgram(program: Program): Lowered2DProgram {
  return analyze2DProgram(program);
}

export function analyze2DProgram(program: Program): ProgramAnalysis2D {
  let analysis = analyzed2DPrograms.get(program);
  if (!analysis) {
    analysis = build2DProgramAnalysis(program);
    analyzed2DPrograms.set(program, analysis);
  }
  return analysis;
}

export function analyze2DNode(node: Entity): ProgramAnalysis2D {
  return analyze2DProgram(requireProgram(node));
}

export function analyze2DAstNode(node: AstNode): ProgramAnalysis2D | undefined {
  const program = findProgram(node);
  return program ? analyze2DProgram(program) : undefined;
}

function requireProgram(node: Entity): Program {
  const program = findProgram(node);
  if (!program) {
    throw new Error("Expected entity to belong to a program.");
  }
  return program;
}

function build2DProgramAnalysis(program: Program): ProgramAnalysis2D {
  const entities = new WeakMap<Entity, Lowered2DEntity>();
  const namedEntities: NamedEntity[] = [];
  const soundControllers: SoundControllerSystem[] = [];
  const events: Event[] = [];

  const visit = (entity: Entity) => {
    entities.set(entity, lower2DEntityStandalone(entity));
    if (entity.name) {
      namedEntities.push(entity as NamedEntity);
    }
    events.push(...entity.events);
    for (const system of entity.systems) {
      if (system.$type === "SoundControllerSystem") {
        soundControllers.push(system as SoundControllerSystem);
      }
    }

    for (const child of entity.children) {
      visit(child);
    }
  };

  visit(program.root);
  const analysis = { entities, events, namedEntities, program, soundControllers };
  const register = (entity: Entity) => {
    analyzed2DEntities.set(entity, analysis);
    for (const child of entity.children) {
      register(child);
    }
  };
  register(program.root);
  return analysis;
}

function lower2DEntityStandalone(entity: Entity): Lowered2DEntity {
  const areaSources: Component[] = [];
  let hasDir = false;
  let hasOpacity = false;
  let hasPos = false;
  let hasRect = false;
  let hasRotate = false;
  let hasShape = false;
  let hasSpeed = false;
  let hasVelocity = false;
  let hasDragEvents = false;
  let hasPointerTargetEvents = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "AreaComponent":
      case "DraggableComponent":
      case "DroppableComponent":
      case "GoalZoneComponent":
        areaSources.push(component);
        break;
      case "SpriteComponent":
      case "CircleComponent":
      case "PolygonComponent":
        hasShape = true;
        break;
      case "DirComponent":
        hasDir = true;
        break;
      case "OpacityComponent":
        hasOpacity = true;
        break;
      case "PosComponent":
        hasPos = true;
        break;
      case "RectComponent":
        hasRect = true;
        hasShape = true;
        break;
      case "RotateComponent":
        hasRotate = true;
        break;
      case "SpeedComponent":
        hasSpeed = true;
        break;
      case "VelocityComponent":
        hasVelocity = true;
        break;
    }
  }

  for (const event of entity.events) {
    switch (event.$type) {
      case "DragStartEvent":
      case "DragMoveEvent":
      case "DragEndEvent":
        hasDragEvents = true;
        hasPointerTargetEvents = true;
        break;
      case "TouchStartEvent":
        hasPointerTargetEvents = true;
        break;
    }
  }

  return {
    accessProperties: build2DAccessProperties({
      hasDir,
      hasOpacity,
      hasPos,
      hasRect,
      hasRotate,
      hasSpeed,
      hasVelocity,
    }),
    area: areaSources.length > 0 ? { sources: areaSources } : undefined,
    entity,
    hasDir,
    hasDragEvents,
    hasOpacity,
    hasPointerTargetEvents,
    hasPos,
    hasRect,
    hasRotate,
    hasShape,
    hasSpeed,
    hasVelocity,
  };
}

function build2DAccessProperties(flags: {
  hasDir: boolean;
  hasOpacity: boolean;
  hasPos: boolean;
  hasRect: boolean;
  hasRotate: boolean;
  hasSpeed: boolean;
  hasVelocity: boolean;
}): string[] {
  const properties: string[] = [];
  if (flags.hasRotate) properties.push("angle");
  if (flags.hasSpeed) properties.push("speed");
  if (flags.hasOpacity) properties.push("opacity");
  if (flags.hasRect) properties.push("width", "height");
  if (flags.hasPos) properties.push("pos");
  if (flags.hasDir) properties.push("dir");
  if (flags.hasVelocity) properties.push("velocity");
  return properties;
}

export function is2DVectorAccessProperty(name: string | undefined): boolean {
  return name !== undefined && (TWO_D_VEC2_PROPERTIES as readonly string[]).includes(name);
}
