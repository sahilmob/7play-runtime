import { ROOT_BINDING } from "@/constants";
import {
  getSoundBindingKey,
  getSoundControllerVarName,
  getSpriteBindingKey,
  stringify,
} from "@/lib/helper";
import { Bindings, BitmapFonts, RootEntity, Sounds, Sprites, System } from "@/types";
import { visitEntityTree } from "@7play/core/entity-tree";
import { getSoundControllerBindingKey } from "@7play/types/schema/binding-ref";

export const buildSprites = (sprites: Sprites, bindings: Bindings): string => {
  const root = bindings.get(ROOT_BINDING);
  return (sprites ?? [])
    .map((sprite) => {
      bindings.set(getSpriteBindingKey(sprite.id), sprite.name);
      return `${root}.loadSprite(${JSON.stringify(sprite.name)}, ${JSON.stringify(sprite.src)});`;
    })
    .join("\n");
};

export const buildSounds = (sounds: Sounds, bindings: Bindings): string => {
  const root = bindings.get(ROOT_BINDING);
  return (sounds ?? [])
    .map((sound) => {
      bindings.set(getSoundBindingKey(sound.id), sound.name);
      return `${root}.loadSound(${JSON.stringify(sound.name)}, ${JSON.stringify(sound.src)});`;
    })
    .join("\n");
};

export const buildBitmapFonts = (bitmapFonts: BitmapFonts, bindings: Bindings): string => {
  const root = bindings.get(ROOT_BINDING);

  return (bitmapFonts ?? [])
    .map((font) => {
      return `${root}.loadBitmapFont(${stringify(font.name)}, ${stringify(font.src)}, ${font.gridW}, ${font.gridH});`;
    })
    .join("\n");
};

export const registerSoundControllerBindings = (root: RootEntity, bindings: Bindings) => {
  visitEntityTree(root, (entity) => {
    for (const system of (entity.systems ?? []) as System[]) {
      if (system.type === "sound-controller") {
        bindings.set(getSoundControllerBindingKey(system.id), getSoundControllerVarName(system.id));
      }
    }
  });
};
