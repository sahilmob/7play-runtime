import { isSoundControllerSystem, type Entity, type SoundControllerSystem } from "@/generated/ast";

export function collectSoundControllers(root: Entity): SoundControllerSystem[] {
  const systems = root.systems?.filter(isSoundControllerSystem) ?? [];
  const children = root.children?.flatMap(collectSoundControllers) ?? [];
  return [...systems, ...children];
}
