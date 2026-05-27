import { createStoreComponent } from "../component-store";

export const JoystickControl = createStoreComponent({ speed: "f32" });
export const JoystickState = createStoreComponent({ active: "ui8" });
export const JoystickMotion = createStoreComponent({ speed: "f32" });
