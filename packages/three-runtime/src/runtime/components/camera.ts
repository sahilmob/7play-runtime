import { defineComponent, Types } from "bitecs";

export const PrimaryCamera = defineComponent();
export const CameraFollow = defineComponent({ target: Types.ui32 });
export const CameraBounds = defineComponent({
  enabled: Types.ui8,
  minX: Types.f32,
  maxX: Types.f32,
  minZ: Types.f32,
  maxZ: Types.f32,
});
