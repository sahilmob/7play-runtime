import type { NodeBase } from "@/ir/shared";
import type { StringExpression, Vec2Expression, Vec2LiteralExpression } from "@/ir/expressions";

export type AnchorValue = "center" | "topleft" | "topright" | "bottomleft" | "bottomright";

export type AnchorComponent = NodeBase<"AnchorComponent"> & {
  anchor: AnchorValue;
};

export type SpriteComponent = NodeBase<"SpriteComponent"> & {
  spriteId: string;
};

export type DirComponent = NodeBase<"DirComponent"> & {
  dir: Vec2LiteralExpression;
};

export type PosComponent = NodeBase<"PosComponent"> & {
  pos: Vec2Expression;
};

export type RotateComponent = NodeBase<"RotateComponent"> & {
  angle: number;
};

export type ScaleComponent = NodeBase<"ScaleComponent"> & {
  scale: number | Vec2LiteralExpression;
};

export type SpeedComponent = NodeBase<"SpeedComponent"> & {
  speed: number;
};

export type VelocityComponent = NodeBase<"VelocityComponent"> & {
  velocity: Vec2LiteralExpression;
};

export type RectComponent = NodeBase<"RectComponent"> & {
  width: number;
  height: number;
};

export type CircleComponent = NodeBase<"CircleComponent"> & {
  radius: number;
};

export type RgbColorComponent = NodeBase<"RgbColorComponent"> & {
  r: number;
  g: number;
  b: number;
};

export type HexColorComponent = NodeBase<"HexColorComponent"> & {
  hex: string;
};

export type OutlineComponent = NodeBase<"OutlineComponent"> & {
  width: number;
  color?: string;
  opacity?: number;
};

export type TextComponent = NodeBase<"TextComponent"> & {
  content?: StringExpression;
  size?: number;
  width?: number;
  font?: string;
};

export type PolygonComponent = NodeBase<"PolygonComponent"> & {
  vertices: Vec2LiteralExpression[];
};

export type OpacityComponent = NodeBase<"OpacityComponent"> & {
  opacity: number;
};

export type Component =
  | AnchorComponent
  | SpriteComponent
  | DirComponent
  | PosComponent
  | RotateComponent
  | ScaleComponent
  | SpeedComponent
  | VelocityComponent
  | RectComponent
  | CircleComponent
  | RgbColorComponent
  | HexColorComponent
  | OutlineComponent
  | TextComponent
  | PolygonComponent
  | OpacityComponent;
