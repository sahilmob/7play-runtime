import type { AstNode } from "langium";
import type { Entity, Event, Program, SoundControllerSystem } from "@/generated/ast";
import { findProgram } from "@/services/find-program";
import { lower2DEntityStandalone } from "@/two-d/lowering/entity";
import type {
  Lowered2DEntity,
  Lowered2DProgram,
  NamedEntity,
  ProgramAnalysis2D,
} from "@/two-d/lowering/types";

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
    if (entity.name) namedEntities.push(entity as NamedEntity);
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
