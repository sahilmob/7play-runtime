import T from "typebox";
import { Anchor, StringExprRef, Vec2, Vec2ExprRef } from "./types";

export const SpriteComp = T.Object({
  spriteId: T.String(),
  type: T.Literal("sprite"),
});

export const PosComp = T.Object({
  type: T.Literal("pos"),
  pos: Vec2ExprRef,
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

const ScaleComp = T.Object({
  type: T.Literal("scale"),
  scale: T.Union([T.Number(), Vec2]),
});

const RectComp = T.Object({
  type: T.Literal("rect"),

  width: T.Number({
    exclusiveMinimum: 0,
  }),
  height: T.Number({
    exclusiveMinimum: 0,
  }),
});

const CircleComp = T.Object({
  type: T.Literal("circle"),
  radius: T.Number({
    exclusiveMinimum: 0,
  }),
});

const RGBColorComp = T.Object({
  type: T.Literal("rgb-color"),
  r: T.Number({
    minimum: 0,
    maximum: 255,
  }),
  g: T.Number({
    minimum: 0,
    maximum: 255,
  }),
  b: T.Number({
    minimum: 0,
    maximum: 255,
  }),
});

const HexColorComp = T.Object({
  type: T.Literal("hex-color"),
  hex: T.String({
    pattern: "^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$",
  }),
});

const OutlineComp = T.Object({
  type: T.Literal("outline"),
  width: T.Number({ default: 1 }),
  color: T.Optional(T.String({ default: "#000000" })),
  opacity: T.Optional(T.Number({ default: 1, minimum: 0, maximum: 1 })),
});

const TextComp = T.Object({
  type: T.Literal("text"),
  content: T.Optional(StringExprRef),
  size: T.Optional(T.Number()),
  width: T.Optional(T.Number()),
  font: T.Optional(T.String()),
});

const PolygonComp = T.Object({
  type: T.Literal("polygon"),
  vertices: T.Array(Vec2),
});

const OpacityComp = T.Object({
  type: T.Literal("opacity"),
  opacity: T.Number({ default: 1, minimum: 0, maximum: 1 }),
});

export const Component = T.Union([
  SpriteComp,
  PosComp,
  AnchorComp,
  RotateComp,
  DirComp,
  VelocityComp,
  SpeedComp,
  ScaleComp,
  RectComp,
  CircleComp,
  RGBColorComp,
  HexColorComp,
  OutlineComp,
  TextComp,
  PolygonComp,
  OpacityComp,
]);
export type ComponentInput = T.Static<typeof Component>;
