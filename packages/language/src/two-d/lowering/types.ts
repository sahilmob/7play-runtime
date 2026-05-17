import type {
  AssignmentValue,
  BooleanExpr,
  CallArg,
  Component,
  Entity,
  Event,
  Program,
  ScalarExpr,
  SoundControllerSystem,
  StringExpr,
  Vec2Expr,
} from "@/generated/ast";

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
  | { kind: "assignLocal"; local: string; value: AssignmentValue }
  | {
      kind: "assignSoundControllerMember";
      controller: string;
      member: string;
      value: AssignmentValue;
    }
  | { kind: "assignStateMember"; entity?: string; member: string; value: AssignmentValue }
  | { kind: "callController"; args: CallArg[]; controller: string; method: string }
  | { kind: "callEntity"; args: CallArg[]; entity: string; method: string }
  | { kind: "callEvent"; event: string; method: string }
  | { kind: "createSoundController"; name: string; options: Lowered2DSoundOptions; sound: string }
  | { kind: "declareLocalVec2"; local: string; x: number; y: number }
  | { kind: "debugLog"; args: (StringExpr | string)[] }
  | { kind: "drawRect"; color?: string; height: ScalarExpr; pos: Vec2Expr; width: ScalarExpr }
  | { kind: "drawText"; content: StringExpr | string; pos: Vec2Expr; size?: ScalarExpr }
  | {
      kind: "if";
      condition: BooleanExpr;
      thenBranch: Lowered2DStatement[];
      elseBranch: Lowered2DStatement[];
    }
  | {
      kind: "repeat";
      body: Lowered2DStatement[];
      count: ScalarExpr;
      local: string;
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

export type Lowered2DAccessName =
  | "angle"
  | "dir"
  | "height"
  | "opacity"
  | "pos"
  | "speed"
  | "velocity"
  | "width";

export type Lowered2DComponentSurface = {
  area?: Lowered2DPrimitive;
  available: Partial<Record<Lowered2DAccessName, true>>;
  hasShape: boolean;
};

export type Lowered2DInteractionSurface = {
  dragSource?: Lowered2DHelperRole;
  dropTarget?: Lowered2DHelperRole;
  hasDragEvents: boolean;
  hasPointerTargetEvents: boolean;
};

export type Lowered2DMemberSurface = {
  accessProperties: string[];
};

export type Lowered2DEntity = {
  components: Lowered2DComponentSurface;
  declarationSystems: Lowered2DStatement[];
  entity: Entity;
  executionSystems: Lowered2DStatement[];
  interactions: Lowered2DInteractionSurface;
  members: Lowered2DMemberSurface;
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

export function has2DComponentCapability(
  lowered: Lowered2DEntity,
  capability: Lowered2DAccessName,
): boolean {
  return lowered.components.available[capability] === true;
}

export function build2DAccessProperties(
  available: Lowered2DComponentSurface["available"],
): string[] {
  const properties: string[] = [];
  if (available.angle) properties.push("angle");
  if (available.speed) properties.push("speed");
  if (available.opacity) properties.push("opacity");
  if (available.width) properties.push("width");
  if (available.height) properties.push("height");
  if (available.pos) properties.push("pos");
  if (available.dir) properties.push("dir");
  if (available.velocity) properties.push("velocity");
  return properties;
}

export function is2DVectorAccessProperty(name: string | undefined): boolean {
  return name !== undefined && (TWO_D_VEC2_PROPERTIES as readonly string[]).includes(name);
}
