import { createStoreComponent, createTagComponent } from "../component-store";

export const Transform = createTagComponent();
export const Position = createStoreComponent({ x: "f32", y: "f32", z: "f32" });
export const Rotation = createStoreComponent({ x: "f32", y: "f32", z: "f32" });
export const Scale = createStoreComponent({ x: "f32", y: "f32", z: "f32" });
export const RuntimeFlags = createStoreComponent({ alive: "ui8", active: "ui8", visible: "ui8" });
export const Updatable = createTagComponent();
export const Raycastable = createTagComponent();
