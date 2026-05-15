import { type Component, type Entity, type Program } from "@/generated/ast";
import { findProgram } from "@/services/find-program";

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

export type Lowered2DProgram = {
  entities: WeakMap<Entity, Lowered2DEntity>;
  program: Program;
};

const TWO_D_VEC2_PROPERTIES = ["pos", "dir", "velocity"] as const;

const lowered2DPrograms = new WeakMap<Program, Lowered2DProgram>();

export function lower2DEntity(entity: Entity): Lowered2DEntity {
  const program = findProgram(entity);
  if (!program) {
    return lower2DEntityStandalone(entity);
  }

  return getLowered2DProgram(entity).entities.get(entity)!;
}

export function getLowered2DProgram(node: Entity): Lowered2DProgram {
  return lower2DProgram(requireProgram(node));
}

export function lower2DProgram(program: Program): Lowered2DProgram {
  let lowered = lowered2DPrograms.get(program);
  if (!lowered) {
    lowered = buildLowered2DProgram(program);
    lowered2DPrograms.set(program, lowered);
  }
  return lowered;
}

function requireProgram(node: Entity): Program {
  const program = findProgram(node);
  if (!program) {
    throw new Error("Expected entity to belong to a program.");
  }
  return program;
}

function buildLowered2DProgram(program: Program): Lowered2DProgram {
  const entities = new WeakMap<Entity, Lowered2DEntity>();

  const visit = (entity: Entity) => {
    entities.set(entity, lower2DEntityStandalone(entity));

    for (const child of entity.children) {
      visit(child);
    }
  };

  visit(program.root);

  return { program, entities };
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
