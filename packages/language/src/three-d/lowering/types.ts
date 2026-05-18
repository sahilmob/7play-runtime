import type {
  AssignmentValue,
  BooleanExpr,
  CallArg,
  Component,
  DraggableComponent,
  Entity,
  AnimateComponent,
  JoystickComponent,
  ModelComponent,
  Program,
  ScalarExpr,
  SoundControllerSystem,
  StringExpr,
  Vec3Expr,
  Vec3LiteralExpr,
} from "@/generated/ast";

export type NamedEntity = Entity & { name: string };

export type Lowered3DPrimitive = {
  sources: ModelComponent[];
};

export type Lowered3DAnimationRole = {
  component: AnimateComponent;
  clip: StringExpr;
  source?: string;
  fade?: ScalarExpr;
  sources: AnimateComponent[];
};

export type Lowered3DHelperRole = {
  sources: Component[];
};

export type Lowered3DDragRole = {
  component: DraggableComponent;
  draggingBindingName?: string;
  sources: DraggableComponent[];
};

export type Lowered3DJoystickRole = {
  component: JoystickComponent;
  movingBindingName?: string;
  speed: ScalarExpr;
  sources: JoystickComponent[];
};

export type Lowered3DSoundOptions = {
  detune?: ScalarExpr;
  loop: boolean;
  paused: boolean;
  speed?: ScalarExpr;
  volume?: ScalarExpr;
};

export type Lowered3DStatement =
  | { kind: "assignLocal"; local: string; value: AssignmentValue }
  | {
      kind: "assignStateMember";
      entity?: string;
      member: string;
      value: AssignmentValue;
    }
  | { kind: "callEntity"; args: CallArg[]; entity: string; method: string }
  | {
      kind: "createSoundController";
      name: string;
      options: Lowered3DSoundOptions;
      sound: string;
    }
  | { kind: "debugLog"; args: (StringExpr | string)[] }
  | {
      kind: "if";
      condition: BooleanExpr;
      thenBranch: Lowered3DStatement[];
      elseBranch: Lowered3DStatement[];
    }
  | {
      kind: "repeat";
      body: Lowered3DStatement[];
      count: ScalarExpr;
      local: string;
    }
  | {
      kind: "repeatEachVec3";
      body: Lowered3DStatement[];
      indexLocal?: string;
      itemLocal: string;
      sourceName: string;
      items: Vec3LiteralExpr[];
    }
  | { kind: "declareLocal"; local: string; value: ScalarExpr }
  | { kind: "moveBy"; by: Vec3Expr }
  | { kind: "moveTo"; position: Vec3Expr }
  | { kind: "playSoundOnce"; options: Lowered3DSoundOptions; sound: string }
  | {
      kind: "renderTemplateInstance";
      overrides: Component[];
      targetKind: "prefab" | "entity";
      targetName: string;
    }
  | {
      keyParts: Array<string | { local: string }>;
      kind: "spawnTemplateInstance";
      key: string;
      layout:
        | { mode: "at"; position: Vec3Expr }
        | {
            mode: "ring";
            angle: ScalarExpr | number;
            center: Vec3Expr;
            radius: ScalarExpr | number;
          }
        | {
            mode: "grid";
            col: ScalarExpr | number;
            origin: Vec3Expr;
            row: ScalarExpr | number;
            step: Vec3Expr;
          };
      targetKind: "prefab";
      targetName: string;
    }
  | { kind: "rotateBy"; by: Vec3Expr }
  | { kind: "setMasterVolume"; value: ScalarExpr }
  | { kind: "setSoundPaused"; controller: string; paused: boolean }
  | { kind: "toggleSoundPaused"; controller: string }
  | {
      kind: "whileOverlapping";
      body: Lowered3DStatement[];
      target: string;
    };

export type Lowered3DTransformName = "pos" | "rotate" | "scale";

export type Lowered3DTransformSurface = {
  available: Partial<Record<Lowered3DTransformName, true>>;
};

export type Lowered3DInteractionSurface = {
  animation?: Lowered3DAnimationRole;
  dragSource?: Lowered3DDragRole;
  dropTarget?: Lowered3DHelperRole;
  hasPointerTargetEvents: boolean;
  joystick?: Lowered3DJoystickRole;
};

export type Lowered3DMemberSurface = {
  accessProperties: string[];
};

export type Lowered3DEntity = {
  declarationSystems: Lowered3DStatement[];
  entity: Entity;
  executionSystems: Lowered3DStatement[];
  interactions: Lowered3DInteractionSurface;
  members: Lowered3DMemberSurface;
  model?: Lowered3DPrimitive;
  transforms: Lowered3DTransformSurface;
};

export type ThreeJsRuntimeFeatures = {
  animation: boolean;
  drag: boolean;
  joystick: boolean;
  models: boolean;
  overlap: boolean;
  repeatedRender: boolean;
  sound: boolean;
  stringState: boolean;
  tint: boolean;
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

export function has3DTransform(
  lowered: Lowered3DEntity,
  transform: Lowered3DTransformName,
): boolean {
  return lowered.transforms.available[transform] === true;
}

export function build3DAccessProperties(transforms: Lowered3DTransformSurface): string[] {
  const properties: string[] = [];
  if (transforms.available.pos) properties.push("pos");
  if (transforms.available.rotate) properties.push("rotate");
  if (transforms.available.scale) properties.push("scale");
  return properties;
}

export function is3DVectorAccessProperty(name: string | undefined): boolean {
  return name !== undefined && (THREE_D_VEC3_PROPERTIES as readonly string[]).includes(name);
}
