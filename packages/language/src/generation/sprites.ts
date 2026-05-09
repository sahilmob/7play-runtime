import { Sprites } from "@/generated/ast.js";
import { stringify } from "@/lib/helpers.js";

export const generateSprites = (sprites: Sprites | undefined, root: string): string => {
  return (sprites?.items ?? [])
    .map((sprite) => {
      return `${root}.loadSprite(${stringify(sprite.name)}, ${stringify(sprite.src)});`;
    })
    .join("\n");
};
