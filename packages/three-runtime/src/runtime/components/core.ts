import { defineComponent, Types } from "bitecs";

export const Transform = defineComponent();
export const Position = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const Rotation = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const Scale = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const RuntimeFlags = defineComponent({ alive: Types.ui8, visible: Types.ui8 });
export const Updatable = defineComponent();
