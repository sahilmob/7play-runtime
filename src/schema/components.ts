import T from "typebox";
import { Anchor, Vec2 } from "./types";

export const SpriteComp = T.Object({
  spriteId: T.String(),
  type: T.Literal("sprite"),
});

export const PosComp = T.Object({
  type: T.Literal("pos"),
  pos: Vec2,
});

export const AnchorComp = T.Object({
  type: T.Literal("anchor"),
  anchor: Anchor,
});

export const RotateComp = T.Object({
  type: T.Literal("rotate"),
  angle: T.Number(),
});

export const DirComp = T.Object({
  type: T.Literal("dir"),
  dir: Vec2,
});

export const VelocityComp = T.Object({
  type: T.Literal("velocity"),
  velocity: Vec2,
});

export const SpeedComp = T.Object({
  type: T.Literal("speed"),
  speed: T.Number(),
});

export const Component = T.Union([
  SpriteComp,
  PosComp,
  AnchorComp,
  RotateComp,
  DirComp,
  VelocityComp,
  SpeedComp,
]);
export type ComponentInput = T.Static<typeof Component>;
