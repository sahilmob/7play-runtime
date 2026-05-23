import { createStoreComponent, createTagComponent } from "../component-store";

export const Space = createTagComponent();
export const Overlay = createStoreComponent({
  screen: "ui8",
  zIndex: "i16",
});
export const Size = createStoreComponent({
  width: "f32",
  height: "f32",
});
export const Anchor = createStoreComponent({
  x: "f32",
  y: "f32",
});
export const Sprite = createStoreComponent({
  frameWidth: "f32",
  frameHeight: "f32",
  fps: "f32",
  source: "ui32",
});
export const Text = createStoreComponent({
  text: "ui32",
  color: "ui32",
  fontSize: "f32",
  align: "i16",
});
export const Follow = createStoreComponent({
  target: "ui32",
});
