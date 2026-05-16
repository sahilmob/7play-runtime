import { defineComponent, Types } from "bitecs";

export const LinearMotion = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const AngularMotion = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const LinearVelocity = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
export const AngularVelocity = defineComponent({ x: Types.f32, y: Types.f32, z: Types.f32 });
