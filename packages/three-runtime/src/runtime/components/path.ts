import { createStoreComponent } from "../component-store";

export const PathFollow = createStoreComponent({
  pathId: "ui32",
  speed: "f32",
  loop: "ui8",
  orient: "ui8",
  active: "ui8",
  completed: "ui8",
  distance: "f32",
  progress: "f32",
  segment: "ui16",
  heading: "f32",
  offsetX: "f32",
  offsetY: "f32",
  offsetZ: "f32",
  sampleX: "f32",
  sampleY: "f32",
  sampleZ: "f32",
});
