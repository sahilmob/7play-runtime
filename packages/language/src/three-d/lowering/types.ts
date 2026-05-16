import type {
  ActivatableComponent,
  AssignmentValue,
  BooleanExpr,
  BuildZoneComponent,
  CarrierComponent,
  CollectorComponent,
  CallArg,
  Component,
  DraggableComponent,
  Entity,
  JoystickComponent,
  ModelComponent,
  Program,
  ScalarExpr,
  SoundControllerSystem,
  SourceZoneComponent,
  StringExpr,
  Vec3Expr,
} from "@/generated/ast";

export type NamedEntity = Entity & { name: string };

export type Lowered3DPrimitive = {
  sources: ModelComponent[];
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

export type Lowered3DCarrierRole = {
  capacityBindingName?: string;
  carriedBindingName?: string;
  component: CarrierComponent;
  sources: CarrierComponent[];
};

export type Lowered3DCollectorRole = {
  amountBindingName?: string;
  component: CollectorComponent;
  sources: CollectorComponent[];
};

export type Lowered3DActivatableRole = {
  component: ActivatableComponent;
  sources: ActivatableComponent[];
  unlockedBindingName?: string;
};

export type Lowered3DSourceZoneRole = {
  component: SourceZoneComponent;
  regrowAmount?: number;
  regrowDelay?: number;
  sources: SourceZoneComponent[];
  stockBindingName?: string;
};

export type Lowered3DBuildZoneRole = {
  completeBindingName?: string;
  component: BuildZoneComponent;
  goalBindingName?: string;
  hoveredBindingName?: string;
  progressBindingName?: string;
  sources: BuildZoneComponent[];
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
  | { kind: "assignStateMember"; entity?: string; member: string; value: AssignmentValue }
  | { kind: "callEntity"; args: CallArg[]; entity: string; method: string }
  | {
      kind: "collectInto";
      amountBinding?: string;
      capacityBinding: string;
      carriedBinding: string;
      stockBinding: string;
      worker: string;
    }
  | {
      kind: "completeBuild";
      completeBinding: string;
      goalBinding: string;
      progressBinding: string;
    }
  | { kind: "createSoundController"; name: string; options: Lowered3DSoundOptions; sound: string }
  | { kind: "debugLog"; args: (StringExpr | string)[] }
  | {
      kind: "depositInto";
      carriedBinding: string;
      goalBinding: string;
      progressBinding: string;
      worker: string;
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
  | { kind: "revealOnComplete"; completeBinding: string; target: string }
  | { kind: "rotateBy"; by: Vec3Expr }
  | { kind: "setMasterVolume"; value: ScalarExpr }
  | { kind: "setSoundPaused"; controller: string; paused: boolean }
  | { kind: "unlockOnComplete"; completeBinding: string; target: string; targetBinding: string }
  | { kind: "toggleSoundPaused"; controller: string };

export type Lowered3DTransformName = "pos" | "rotate" | "scale";

export type Lowered3DTransformSurface = {
  available: Partial<Record<Lowered3DTransformName, true>>;
};

export type Lowered3DInteractionSurface = {
  activatable?: Lowered3DActivatableRole;
  buildZone?: Lowered3DBuildZoneRole;
  carrier?: Lowered3DCarrierRole;
  collector?: Lowered3DCollectorRole;
  dragSource?: Lowered3DDragRole;
  dropTarget?: Lowered3DHelperRole;
  goalTarget?: Lowered3DHelperRole;
  hasPointerTargetEvents: boolean;
  joystick?: Lowered3DJoystickRole;
  revealable?: Lowered3DHelperRole;
  sourceZone?: Lowered3DSourceZoneRole;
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
  drag: boolean;
  joystick: boolean;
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
