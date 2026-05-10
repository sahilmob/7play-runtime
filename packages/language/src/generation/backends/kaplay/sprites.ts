import type { Sprites } from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export const generateSprites = (sprites: Sprites | undefined, rootBinding: string): string => {
  return (sprites?.items ?? [])
    .map((sprite) => {
      return `${rootBinding}.loadSprite(${stringify(sprite.name)}, ${stringify(sprite.src)});`;
    })
    .join("\n");
};
