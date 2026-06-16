export const TOP_LEVEL_DECLARATION_NAMES = [
  "audio",
  "sprites",
  "models",
  "entities",
  "systems",
  "prefabs",
] as const;

export type TopLevelDeclaration = (typeof TOP_LEVEL_DECLARATION_NAMES)[number];

type RuntimeTypeMap = {
  number: number;
  pathSegments: [number, number, number][];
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
} as const;

export type ComponentName = keyof typeof COMPONENT_DEFINITIONS;
export type ComponentNameWithArgCount<TCount extends number> = {
  [Name in ComponentName]: (typeof COMPONENT_DEFINITIONS)[Name]["args"]["length"] extends TCount
    ? Name
    : never;
}[ComponentName];
export type MarkerComponentName = ComponentNameWithArgCount<0>;
export type Vec3LikeComponentName = ComponentNameWithArgCount<3>;

type ComponentArgs<TArgs extends readonly (keyof RuntimeTypeMap)[]> = {
  [Index in keyof TArgs]: TArgs[Index] extends keyof RuntimeTypeMap
    ? RuntimeTypeMap[TArgs[Index]]
    : never;
};

export type ComponentFactoryMap = {
  [Name in ComponentName]: (
    ...args: ComponentArgs<(typeof COMPONENT_DEFINITIONS)[Name]["args"]>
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
}
