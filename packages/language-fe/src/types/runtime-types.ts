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
} as const;

export type ComponentName = keyof typeof COMPONENT_DEFINITIONS;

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
}
