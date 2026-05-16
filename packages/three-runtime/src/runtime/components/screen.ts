import { createStoreComponent, createTagComponent } from "../component-store";

export const ScreenSpace = createTagComponent();
export const ScreenRect = createStoreComponent({
  x: "f32",
  y: "f32",
  width: "f32",
  height: "f32",
  anchorX: "f32",
  anchorY: "f32",
  zIndex: "i16",
});
export const ScreenSprite = createStoreComponent({
  frameWidth: "f32",
  frameHeight: "f32",
  fps: "f32",
});

export const screenSpriteSources: string[] = [];
