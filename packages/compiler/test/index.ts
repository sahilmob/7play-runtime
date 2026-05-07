import {
  getSpriteBindingKey,
  ROOT_BINDING,
  Sprites,
} from "../src";

export const buildBindings = (sprites?: Sprites) => {
  const map = new Map();

  map.set(ROOT_BINDING, "k");

  sprites?.forEach((s) => map.set(getSpriteBindingKey(s.id), s.id));

  return map;
};
