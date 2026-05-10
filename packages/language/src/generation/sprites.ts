import { Sprites } from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export const generateSprites = (sprites: Sprites | undefined, root: string): string => {
  return (sprites?.items ?? [])
    .map((sprite) => {
      return `${root}.loadSprite(${stringify(sprite.name)}, ${stringify(sprite.src)});`;
    })
    .join("\n");
};
