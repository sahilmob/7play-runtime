import { createStoreComponent } from "../component-store";

export const JoystickControl = createStoreComponent({ speed: "f32" });
export const JoystickState = createStoreComponent({ active: "ui8", speed: "f32" });
