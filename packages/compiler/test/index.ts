import { ROOT_BINDING } from "@/constants";
import { getSpriteBindingKey } from "@/lib/helper";
import { Sprites } from "@/types";

export const buildBindings = (sprites?: Sprites) => {
  const map = new Map();

  map.set(ROOT_BINDING, "k");

  sprites?.forEach((s) => map.set(getSpriteBindingKey(s.id), s.id));

  return map;
};
