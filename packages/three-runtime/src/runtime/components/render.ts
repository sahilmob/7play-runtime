import { createObjectStoreComponent, createStoreComponent } from "../component-store";

export const ModelRef = createStoreComponent({ label: "ui32" });
export const Sprite = createStoreComponent({
  align: "i16",
  frameWidth: "f32",
  frameHeight: "f32",
  fps: "f32",
  source: "ui32",
});
export const SpriteSequence = createObjectStoreComponent({
  sources: true,
});
export const Tint = createStoreComponent({ color: "ui32" });
