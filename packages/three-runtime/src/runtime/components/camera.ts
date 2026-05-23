import { createStoreComponent, createTagComponent } from "../component-store";

export const PrimaryCamera = createTagComponent();
export const CameraFollow = createStoreComponent({ target: "ui32" });
export const CameraLookTarget = createStoreComponent({
  x: "f32",
  y: "f32",
  z: "f32",
});
export const CameraBounds = createStoreComponent({
  enabled: "ui8",
  minX: "f32",
  maxX: "f32",
  minY: "f32",
  maxY: "f32",
  minZ: "f32",
  maxZ: "f32",
});
