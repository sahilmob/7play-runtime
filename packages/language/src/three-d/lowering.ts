import { type Component, type Entity, type ModelComponent, type Program } from "@/generated/ast";
import { findProgram } from "@/services/find-program";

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

export type Lowered3DProgram = {
  entities: WeakMap<Entity, Lowered3DEntity>;
  program: Program;
};

const THREE_D_VEC3_PROPERTIES = ["pos", "rotate", "scale"] as const;

const lowered3DPrograms = new WeakMap<Program, Lowered3DProgram>();

export function lower3DEntity(entity: Entity): Lowered3DEntity {
  const program = findProgram(entity);
  if (!program) {
    return lower3DEntityStandalone(entity);
  }

  return getLowered3DProgram(entity).entities.get(entity)!;
}

export function getLowered3DProgram(node: Entity): Lowered3DProgram {
  return lower3DProgram(requireProgram(node));
}

export function lower3DProgram(program: Program): Lowered3DProgram {
  let lowered = lowered3DPrograms.get(program);
  if (!lowered) {
    lowered = buildLowered3DProgram(program);
    lowered3DPrograms.set(program, lowered);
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

function buildLowered3DProgram(program: Program): Lowered3DProgram {
  const entities = new WeakMap<Entity, Lowered3DEntity>();

  const visit = (entity: Entity) => {
    entities.set(entity, lower3DEntityStandalone(entity));

    for (const child of entity.children) {
      visit(child);
    }
  };

  visit(program.root);

  return { program, entities };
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
