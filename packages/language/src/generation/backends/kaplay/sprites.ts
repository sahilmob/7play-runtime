import type { Sprites } from "@/generated/ast";
import { ROOT_BINDING } from "@/generation/backends/kaplay/shared";
import { stringify } from "@/lib/helpers";

export const generateSprites = (sprites: Sprites | undefined): string => {
  return (sprites?.items ?? [])
    .map((sprite) => {
      return `${ROOT_BINDING}.loadSprite(${stringify(sprite.name)}, ${stringify(sprite.src)});`;
    })
    .join("\n");
};
