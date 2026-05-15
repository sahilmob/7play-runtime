import type { AstNode } from "langium";
import {
  type AssignmentValue,
  type CallArg,
  type BooleanExpr,
  type Component,
  type Entity,
  type Event,
  type Program,
  type ScalarExpr,
  type SoundControllerSystem,
  type Statement,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { findProgram } from "@/services/find-program";

export type NamedEntity = Entity & { name: string };

export type Lowered2DPrimitive = {
  sources: Component[];
};

export type Lowered2DHelperRole = {
  sources: Component[];
};

export type Lowered2DSoundOptions = {
  detune?: ScalarExpr;
  loop: boolean;
  paused: boolean;
  speed?: ScalarExpr;
  volume?: ScalarExpr;
};

export type Lowered2DStatement =
  | {
      kind: "assignLocal";
      local: string;
      value: AssignmentValue;
    }
  | {
      kind: "assignSoundControllerMember";
      controller: string;
      member: string;
      value: AssignmentValue;
    }
  | {
      kind: "assignStateMember";
      entity?: string;
      member: string;
      value: AssignmentValue;
    }
  | {
      kind: "callController";
      args: CallArg[];
      controller: string;
      method: string;
    }
  | {
      kind: "callEntity";
      args: CallArg[];
      entity: string;
      method: string;
    }
  | {
      kind: "callEvent";
      event: string;
      method: string;
    }
  | {
      kind: "createSoundController";
      name: string;
      options: Lowered2DSoundOptions;
      sound: string;
    }
  | {
      kind: "declareLocalVec2";
      local: string;
      x: number;
      y: number;
    }
  | {
      kind: "debugLog";
      args: (StringExpr | string)[];
    }
  | {
      kind: "drawRect";
      color?: string;
      height: ScalarExpr;
      pos: Vec2Expr;
      width: ScalarExpr;
    }
  | {
      kind: "drawText";
      content: StringExpr | string;
      pos: Vec2Expr;
      size?: ScalarExpr;
    }
  | {
      kind: "if";
      condition: BooleanExpr;
      thenBranch: Lowered2DStatement[];
      elseBranch: Lowered2DStatement[];
    }
  | { kind: "kaboom"; position: Vec2Expr }
  | { kind: "declareLocal"; local: string; value: ScalarExpr }
  | { kind: "moveBy"; by: Vec2Expr }
  | { kind: "moveByNormalizedVec2IfNonZero"; local: string; scale: ScalarExpr }
  | { kind: "moveTo"; position: Vec2Expr }
  | { kind: "onUpdate"; body: Lowered2DStatement[] }
  | { kind: "playSoundOnce"; options: Lowered2DSoundOptions; sound: string }
  | { kind: "rotateBy"; by: ScalarExpr }
  | { kind: "rotateByDelta"; speed: ScalarExpr }
  | {
      kind: "setVec2AxisOnKeyDown";
      axis: "x" | "y";
      key: "left" | "right" | "up" | "down";
      local: string;
      value: number;
    }
  | { kind: "setMasterVolume"; value: ScalarExpr }
  | { kind: "setSoundPaused"; controller: string; paused: boolean }
  | { kind: "toggleSoundPaused"; controller: string };

export type Lowered2DEntity = {
  accessProperties: string[];
  area?: Lowered2DPrimitive;
  declarationSystems: Lowered2DStatement[];
  dragSource?: Lowered2DHelperRole;
  dropTarget?: Lowered2DHelperRole;
  entity: Entity;
  executionSystems: Lowered2DStatement[];
  goalTarget?: Lowered2DHelperRole;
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
  const dragSourceComponents: Component[] = [];
  const dropTargetComponents: Component[] = [];
  const goalTargetComponents: Component[] = [];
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
        areaSources.push(component);
        break;
      case "DraggableComponent":
        areaSources.push(component);
        dragSourceComponents.push(component);
        break;
      case "DroppableComponent":
        areaSources.push(component);
        dropTargetComponents.push(component);
        break;
      case "GoalZoneComponent":
        areaSources.push(component);
        dropTargetComponents.push(component);
        goalTargetComponents.push(component);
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
    declarationSystems: lower2DStatementsByPhase(entity.systems, "declaration"),
    dragSource: dragSourceComponents.length > 0 ? { sources: dragSourceComponents } : undefined,
    dropTarget: dropTargetComponents.length > 0 ? { sources: dropTargetComponents } : undefined,
    entity,
    executionSystems: lower2DStatementsByPhase(entity.systems, "execution"),
    goalTarget: goalTargetComponents.length > 0 ? { sources: goalTargetComponents } : undefined,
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

function lower2DStatementsByPhase(
  systems: readonly Statement[] | undefined,
  phase: "declaration" | "execution",
): Lowered2DStatement[] {
  const lowered: Lowered2DStatement[] = [];
  for (const system of systems ?? []) {
    if (get2DSystemPhase(system) === phase) {
      lowered.push(lower2DStatement(system));
    }
  }
  return lowered;
}

function get2DSystemPhase(system: Statement): "declaration" | "execution" {
  return system.$type === "SoundControllerSystem" ? "declaration" : "execution";
}

function lower2DStatement(statement: Statement): Lowered2DStatement {
  switch (statement.$type) {
    case "ArrowKeysMovementSystem": {
      const arrowKeys = statement as Statement & { speed: ScalarExpr };
      return {
        kind: "onUpdate",
        body: [
          { kind: "declareLocalVec2", local: "direction", x: 0, y: 0 },
          { kind: "setVec2AxisOnKeyDown", axis: "x", key: "left", local: "direction", value: -1 },
          { kind: "setVec2AxisOnKeyDown", axis: "x", key: "right", local: "direction", value: 1 },
          { kind: "setVec2AxisOnKeyDown", axis: "y", key: "up", local: "direction", value: -1 },
          { kind: "setVec2AxisOnKeyDown", axis: "y", key: "down", local: "direction", value: 1 },
          { kind: "moveByNormalizedVec2IfNonZero", local: "direction", scale: arrowKeys.speed },
        ],
      };
    }
    case "ConstantVelocitySystem": {
      const constantVelocity = statement as Statement & { velocity: Vec2Expr };
      return {
        kind: "onUpdate",
        body: [{ kind: "moveBy", by: constantVelocity.velocity }],
      };
    }
    case "IfSystem": {
      const ifSystem = statement as Statement & {
        condition: BooleanExpr;
        thenBranch: Statement[];
        elseBranch: Statement[];
      };
      return {
        kind: "if",
        condition: ifSystem.condition,
        thenBranch: lower2DStatements(ifSystem.thenBranch),
        elseBranch: lower2DStatements(ifSystem.elseBranch),
      };
    }
    case "MoveBySystem":
      return { kind: "moveBy", by: (statement as Statement & { by: Vec2Expr }).by };
    case "MoveToSystem":
      return {
        kind: "moveTo",
        position: (statement as Statement & { position: Vec2Expr }).position,
      };
    case "CallSystem": {
      const callSystem = statement as Statement & {
        args?: CallArg[];
        target:
          | {
              $type: "EntityCallTarget";
              entity: { $refText: string };
              method: { $refText: string };
            }
          | {
              $type: "EventCallTarget";
              event: { $refText: string };
              method: { $refText: string };
            }
          | {
              $type: "SoundControllerCallTarget";
              controller: { $refText: string };
              method: { $refText: string };
            };
      };
      switch (callSystem.target.$type) {
        case "EntityCallTarget":
          return {
            kind: "callEntity",
            args: [...(callSystem.args ?? [])],
            entity: callSystem.target.entity.$refText,
            method: callSystem.target.method.$refText,
          };
        case "EventCallTarget":
          return {
            kind: "callEvent",
            event: callSystem.target.event.$refText,
            method: callSystem.target.method.$refText,
          };
        case "SoundControllerCallTarget":
          return {
            kind: "callController",
            args: [...(callSystem.args ?? [])],
            controller: callSystem.target.controller.$refText,
            method: callSystem.target.method.$refText,
          };
      }
    }
    case "DebugLogSystem":
      return {
        kind: "debugLog",
        args: [...((statement as Statement & { args: (StringExpr | string)[] }).args ?? [])],
      };
    case "DrawRectSystem": {
      const drawRect = statement as Statement & {
        color?: string;
        height: ScalarExpr;
        pos: Vec2Expr;
        width: ScalarExpr;
      };
      return {
        kind: "drawRect",
        color: drawRect.color,
        height: drawRect.height,
        pos: drawRect.pos,
        width: drawRect.width,
      };
    }
    case "DrawTextSystem": {
      const drawText = statement as Statement & {
        content: StringExpr | string;
        pos: Vec2Expr;
        size?: ScalarExpr;
      };
      return {
        kind: "drawText",
        content: drawText.content,
        pos: drawText.pos,
        size: drawText.size,
      };
    }
    case "KaboomSystem":
      return {
        kind: "kaboom",
        position: (statement as Statement & { position: Vec2Expr }).position,
      };
    case "LetSystem":
      return {
        kind: "declareLocal",
        local: (statement as Statement & { name: string }).name,
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "PauseSoundSystem":
      return {
        kind: "setSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
        paused: true,
      };
    case "PlaySoundOnceSystem": {
      const playSound = statement as Statement & {
        options?: readonly { $type: string }[];
        sound: { $refText: string };
      };
      return {
        kind: "playSoundOnce",
        options: lower2DSoundOptions(playSound.options),
        sound: playSound.sound.$refText,
      };
    }
    case "RotateSystem":
      return { kind: "rotateBy", by: (statement as Statement & { by: ScalarExpr }).by };
    case "ResumeSoundSystem":
      return {
        kind: "setSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
        paused: false,
      };
    case "SetVolumeSystem":
      return {
        kind: "setMasterVolume",
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "SetSystem": {
      const setSystem = statement as Statement & {
        target:
          | { $type: "LocalAssignmentTarget"; local: { local: string } }
          | {
              $type: "GenericRefExpr";
              access: unknown[];
              target: { $refText?: string; ref?: unknown };
            };
        value: AssignmentValue;
      };

      if (setSystem.target.$type === "LocalAssignmentTarget") {
        return {
          kind: "assignLocal",
          local: setSystem.target.local.local,
          value: setSystem.value,
        };
      }

      if (
        setSystem.target.$type === "GenericRefExpr" &&
        setSystem.target.access.length === 1 &&
        setSystem.target.target.$refText !== "state"
      ) {
        const member = getPropertyAccessMemberName(setSystem.target.access[0]);
        if (member) {
          return {
            kind: "assignSoundControllerMember",
            controller: setSystem.target.target.$refText ?? "",
            member,
            value: setSystem.value,
          };
        }
      }

      if (setSystem.target.$type === "GenericRefExpr") {
        if (setSystem.target.target.$refText === "state") {
          const member = getPropertyAccessMemberName(setSystem.target.access[0]);
          if (member) {
            return {
              kind: "assignStateMember",
              member,
              value: setSystem.value,
            };
          }
        }
        if (setSystem.target.access.length === 2) {
          const first = getPropertyAccessMemberName(setSystem.target.access[0]);
          const member = getPropertyAccessMemberName(setSystem.target.access[1]);
          if (first === "state" && member) {
            return {
              kind: "assignStateMember",
              entity: setSystem.target.target.$refText ?? "",
              member,
              value: setSystem.value,
            };
          }
        }
      }

      return {
        kind: "debugLog",
        args: [`Unsupported set target: ${(statement as { $type?: string }).$type ?? "unknown"}`],
      };
    }
    case "SoundControllerSystem": {
      const soundController = statement as Statement & {
        name: string;
        options?: readonly { $type: string }[];
        sound: { $refText: string };
      };
      return {
        kind: "createSoundController",
        name: soundController.name,
        options: lower2DSoundOptions(soundController.options),
        sound: soundController.sound.$refText,
      };
    }
    case "SpinSystem": {
      const spin = statement as Statement & { speed: ScalarExpr };
      return {
        kind: "onUpdate",
        body: [{ kind: "rotateByDelta", speed: spin.speed }],
      };
    }
    case "ToggleSoundSystem":
      return {
        kind: "toggleSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
      };
    default:
      return {
        kind: "debugLog",
        args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
      };
  }
}

export function lower2DStatements(systems: readonly Statement[] | undefined): Lowered2DStatement[] {
  const lowered: Lowered2DStatement[] = [];
  for (const system of systems ?? []) {
    lowered.push(lower2DStatement(system));
  }
  return lowered;
}

function lower2DSoundOptions(
  options: readonly ({ $type: string } & Record<string, unknown>)[] | undefined,
): Lowered2DSoundOptions {
  const lowered: Lowered2DSoundOptions = {
    loop: false,
    paused: false,
  };

  for (const option of options ?? []) {
    switch (option.$type) {
      case "LoopSoundOption":
        lowered.loop = true;
        break;
      case "PausedSoundOption":
        lowered.paused = true;
        break;
      case "DetuneSoundOption":
        lowered.detune = option.detune as ScalarExpr;
        break;
      case "VolumeSoundOption":
        lowered.volume = option.volume as ScalarExpr;
        break;
      case "SpeedSoundOption":
        lowered.speed = option.speed as ScalarExpr;
        break;
    }
  }

  return lowered;
}

function getPropertyAccessMemberName(access: unknown): string | undefined {
  if (
    access &&
    typeof access === "object" &&
    "$type" in access &&
    (access as { $type?: string }).$type === "PropertyAccess" &&
    "member" in access &&
    access.member &&
    typeof access.member === "object" &&
    "$refText" in access.member &&
    typeof access.member.$refText === "string"
  ) {
    return access.member.$refText;
  }

  return undefined;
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
