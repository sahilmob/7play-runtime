import { RuntimeAnimation } from "./compile-ctx";

export const TOP_LEVEL_DECLARATION_NAMES = [
  "audio",
  "sprites",
  "models",
  "entities",
  "systems",
  "prefabs",
] as const;

type Vec3LikeList = [number, number, number];
type EntityId = number;

export type TopLevelDeclaration = (typeof TOP_LEVEL_DECLARATION_NAMES)[number];

type RuntimeTypeMap = {
  number: number;
  string: string;
  boolean: boolean;
  entityId: EntityId;
  entityIdList: EntityId[];
  animation: RuntimeAnimation[];
  pathSegments: Vec3LikeList[];
};

type RuntimeArgType = keyof RuntimeTypeMap;
type ComponentDefinition = {
  args: readonly RuntimeArgType[];
  optionalArgs?: readonly RuntimeArgType[];
};

export const COMPONENT_DEFINITIONS = {
  Position: {
    args: ["number", "number", "number"],
  },
  Rotation: {
    args: ["number", "number", "number"],
  },
  Scale: {
    args: ["number", "number", "number"],
  },
  Scene: {
    args: [],
  },
  Carrier: {
    args: [],
  },
  Acquired: {
    args: [],
  },
  Despawned: {
    args: [],
  },
  DropTarget: {
    args: [],
  },
  BoxCollider: {
    args: ["number", "number", "number"],
  },
  CapsuleCollider: {
    args: ["number", "number"],
  },
  CylinderCollider: {
    args: ["number", "number"],
  },
  SphereCollider: {
    args: ["number"],
  },
  Draggable: {
    args: ["number", "number", "number"],
  },
  SpawnOrder: {
    args: ["number"],
  },
  Path: {
    args: ["number", "pathSegments"],
  },
  Animation: {
    args: ["animation"],
  },
  Audio: {
    args: ["string"],
    optionalArgs: ["number", "boolean"],
  },
  PositionalAudio: {
    args: ["string", "number"],
    optionalArgs: ["number", "boolean"],
  },
  CarriedBy: {
    args: ["entityId"],
    optionalArgs: ["number", "number", "number"],
  },
  Carrying: {
    args: ["entityIdList"],
  },
  FollowsPath: {
    args: ["entityId", "number"],
    optionalArgs: ["boolean", "number"],
  },
  Occupies: {
    args: ["entityId"],
  },
} as const satisfies Record<string, ComponentDefinition>;

export type ComponentName = keyof typeof COMPONENT_DEFINITIONS;
export type ComponentNameWithArgCount<TCount extends number> = {
  [Name in ComponentName]: (typeof COMPONENT_DEFINITIONS)[Name]["args"]["length"] extends TCount
    ? Name
    : never;
}[ComponentName];
export type MarkerComponentName = ComponentNameWithArgCount<0>;
export type Vec3LikeComponentName = ComponentNameWithArgCount<3>;

type ComponentArgs<TArgs extends readonly RuntimeArgType[]> = {
  -readonly [Index in keyof TArgs]: TArgs[Index] extends RuntimeArgType
    ? RuntimeTypeMap[TArgs[Index]]
    : never;
};

type OptionalComponentArgs<TArgs extends readonly RuntimeArgType[]> = {
  -readonly [Index in keyof TArgs]?: TArgs[Index] extends keyof RuntimeTypeMap
    ? RuntimeTypeMap[TArgs[Index]]
    : never;
};

type ComponentOptionalArgs<TDefinition extends ComponentDefinition> = TDefinition extends {
  optionalArgs: infer TArgs extends readonly RuntimeArgType[];
}
  ? OptionalComponentArgs<TArgs>
  : [];

export type ComponentFactoryMap = {
  [Name in ComponentName]: (
    ...args: [
      ...ComponentArgs<(typeof COMPONENT_DEFINITIONS)[Name]["args"]>,
      ...ComponentOptionalArgs<(typeof COMPONENT_DEFINITIONS)[Name]>,
    ]
  ) => void;
};

declare global {
  const Position: ComponentFactoryMap["Position"];
  const Rotation: ComponentFactoryMap["Rotation"];
  const Scale: ComponentFactoryMap["Scale"];
  const Scene: ComponentFactoryMap["Scene"];
  const Carrier: ComponentFactoryMap["Carrier"];
  const Acquired: ComponentFactoryMap["Acquired"];
  const DropTarget: ComponentFactoryMap["DropTarget"];
  const Despawned: ComponentFactoryMap["Despawned"];
  const BoxCollider: ComponentFactoryMap["BoxCollider"];
  const CapsuleCollider: ComponentFactoryMap["CapsuleCollider"];
  const CylinderCollider: ComponentFactoryMap["CylinderCollider"];
  const SphereCollider: ComponentFactoryMap["SphereCollider"];
  const Draggable: ComponentFactoryMap["Draggable"];
  const SpawnOrder: ComponentFactoryMap["SpawnOrder"];
  const Path: ComponentFactoryMap["Path"];
  const Animation: ComponentFactoryMap["Animation"];
  const Audio: ComponentFactoryMap["Audio"];
  const PositionalAudio: ComponentFactoryMap["PositionalAudio"];
  const CarriedBy: ComponentFactoryMap["CarriedBy"];
  const Carrying: ComponentFactoryMap["Carrying"];
  const FollowsPath: ComponentFactoryMap["FollowsPath"];
  const Occupies: ComponentFactoryMap["Occupies"];
}
