export type TopLevelDeclaration =
  | "entities"
  | "systems"
  | "prefabs"
  | "audio"
  | "sprites"
  | "models";

export type ComponentFactoryMap = {
  Position: (x: number, y: number, z: number) => void;
};

export type ComponentName = keyof ComponentFactoryMap;

declare global {
  const Position: ComponentFactoryMap["Position"];
}
