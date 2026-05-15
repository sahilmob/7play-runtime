import type { AstNode } from "langium";
import {
  type AssignmentValue,
  type CallArg,
  isProgram3D,
  type BooleanExpr,
  type Component,
  type Entity,
  type ModelComponent,
  type Program,
  type ScalarExpr,
  type SoundControllerSystem,
  type Statement,
  type StringExpr,
  type Vec3Expr,
} from "@/generated/ast";
import { findProgram } from "@/services/find-program";
import { walkAst } from "@/validation/validation-utils";

export type NamedEntity = Entity & { name: string };

export type Lowered3DPrimitive = {
  sources: ModelComponent[];
};

export type Lowered3DHelperRole = {
  sources: Component[];
};

export type Lowered3DSoundOptions = {
  detune?: ScalarExpr;
  loop: boolean;
  paused: boolean;
  speed?: ScalarExpr;
  volume?: ScalarExpr;
};

export type Lowered3DStatement =
  | {
      kind: "assignLocal";
      local: string;
      value: AssignmentValue;
    }
  | {
      kind: "assignStateMember";
      entity?: string;
      member: string;
      value: AssignmentValue;
    }
  | {
      kind: "callEntity";
      args: CallArg[];
      entity: string;
      method: string;
    }
  | {
      kind: "createSoundController";
      name: string;
      options: Lowered3DSoundOptions;
      sound: string;
    }
  | {
      kind: "debugLog";
      args: (StringExpr | string)[];
    }
  | {
      kind: "if";
      condition: BooleanExpr;
      thenBranch: Lowered3DStatement[];
      elseBranch: Lowered3DStatement[];
    }
  | { kind: "declareLocal"; local: string; value: ScalarExpr }
  | { kind: "moveBy"; by: Vec3Expr }
  | { kind: "moveTo"; position: Vec3Expr }
  | { kind: "playSoundOnce"; options: Lowered3DSoundOptions; sound: string }
  | { kind: "rotateBy"; by: Vec3Expr }
  | { kind: "setMasterVolume"; value: ScalarExpr }
  | { kind: "setSoundPaused"; controller: string; paused: boolean }
  | { kind: "toggleSoundPaused"; controller: string };

export type Lowered3DEntity = {
  accessProperties: string[];
  declarationSystems: Lowered3DStatement[];
  dragSource?: Lowered3DHelperRole;
  dropTarget?: Lowered3DHelperRole;
  entity: Entity;
  executionSystems: Lowered3DStatement[];
  goalTarget?: Lowered3DHelperRole;
  hasPointerTargetEvents: boolean;
  hasPos: boolean;
  hasRotate: boolean;
  hasScale: boolean;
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
        case "Enter3DEvent":
        case "Exit3DEvent":
          features.overlap = true;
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
  const dragSourceComponents: Component[] = [];
  const dropTargetComponents: Component[] = [];
  const goalTargetComponents: Component[] = [];
  const modelSources: ModelComponent[] = [];
  let hasPointerTargetEvents = false;
  let hasPos = false;
  let hasRotate = false;
  let hasScale = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "DraggableComponent":
        dragSourceComponents.push(component);
        break;
      case "DroppableComponent":
        dropTargetComponents.push(component);
        break;
      case "GoalZoneComponent":
        dropTargetComponents.push(component);
        goalTargetComponents.push(component);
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
    declarationSystems: lower3DStatementsByPhase(entity.systems, "declaration"),
    dragSource: dragSourceComponents.length > 0 ? { sources: dragSourceComponents } : undefined,
    dropTarget: dropTargetComponents.length > 0 ? { sources: dropTargetComponents } : undefined,
    entity,
    executionSystems: lower3DStatementsByPhase(entity.systems, "execution"),
    goalTarget: goalTargetComponents.length > 0 ? { sources: goalTargetComponents } : undefined,
    hasPointerTargetEvents,
    hasPos,
    hasRotate,
    hasScale,
    model: modelSources.length > 0 ? { sources: modelSources } : undefined,
  };
}

function lower3DStatementsByPhase(
  systems: readonly Statement[] | undefined,
  phase: "declaration" | "execution",
): Lowered3DStatement[] {
  const lowered: Lowered3DStatement[] = [];
  for (const system of systems ?? []) {
    if (get3DSystemPhase(system) === phase) {
      lowered.push(lower3DStatement(system));
    }
  }
  return lowered;
}

function get3DSystemPhase(system: Statement): "declaration" | "execution" {
  return system.$type === "SoundControllerSystem" ? "declaration" : "execution";
}

function lower3DStatement(statement: Statement): Lowered3DStatement {
  switch (statement.$type) {
    case "DebugLog3DSystem":
      return {
        kind: "debugLog",
        args: [...((statement as Statement & { args: (StringExpr | string)[] }).args ?? [])],
      };
    case "IfSystem": {
      const ifSystem = statement as Statement & {
        condition: BooleanExpr;
        thenBranch: Statement[];
        elseBranch: Statement[];
      };
      return {
        kind: "if",
        condition: ifSystem.condition,
        thenBranch: lower3DStatements(ifSystem.thenBranch),
        elseBranch: lower3DStatements(ifSystem.elseBranch),
      };
    }
    case "LetSystem":
      return {
        kind: "declareLocal",
        local: (statement as Statement & { name: string }).name,
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "MoveBy3DSystem":
      return { kind: "moveBy", by: (statement as Statement & { by: Vec3Expr }).by };
    case "MoveTo3DSystem":
      return {
        kind: "moveTo",
        position: (statement as Statement & { position: Vec3Expr }).position,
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
        options: lower3DSoundOptions(playSound.options),
        sound: playSound.sound.$refText,
      };
    }
    case "RotateBy3DSystem":
      return { kind: "rotateBy", by: (statement as Statement & { by: Vec3Expr }).by };
    case "CallSystem": {
      const callSystem = statement as Statement & {
        args?: CallArg[];
        target: {
          $type: "EntityCallTarget";
          entity: { $refText: string };
          method: { $refText: string };
        };
      };
      if (callSystem.target.$type === "EntityCallTarget") {
        return {
          kind: "callEntity",
          args: [...(callSystem.args ?? [])],
          entity: callSystem.target.entity.$refText,
          method: callSystem.target.method.$refText,
        };
      }
      return {
        kind: "debugLog",
        args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
      };
    }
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
        args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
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
        options: lower3DSoundOptions(soundController.options),
        sound: soundController.sound.$refText,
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

export function lower3DStatements(systems: readonly Statement[] | undefined): Lowered3DStatement[] {
  const lowered: Lowered3DStatement[] = [];
  for (const system of systems ?? []) {
    lowered.push(lower3DStatement(system));
  }
  return lowered;
}

function lower3DSoundOptions(
  options: readonly ({ $type: string } & Record<string, unknown>)[] | undefined,
): Lowered3DSoundOptions {
  const lowered: Lowered3DSoundOptions = {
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
