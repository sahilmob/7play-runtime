import T from "typebox";

export const Vec2 = T.Object({
  x: T.Number(),
  y: T.Number(),
});

export const BindingCall = T.Object({
  type: T.Literal("call"),
  name: T.String(),
});

export const BindingPathSegment = T.Union([T.String(), BindingCall]);
export type BindingPathSegmentInput = T.Static<typeof BindingPathSegment>;

export const EntityBindingRef = T.Object({
  type: T.Literal("binding-ref"),
  entityId: T.String(),
  path: T.Array(BindingPathSegment, {
    minItems: 1,
  }),
});

export const EventBindingRef = T.Object({
  type: T.Literal("binding-ref"),
  eventId: T.String(),
  path: T.Array(BindingPathSegment, {
    minItems: 1,
  }),
});

export const SoundControllerBindingRef = T.Object({
  soundControllerId: T.String(),
  type: T.Literal("binding-ref"),
  path: T.Optional(
    T.Array(BindingPathSegment, {
      minItems: 1,
    }),
  ),
});

export const BindingRef = T.Union([
  EntityBindingRef,
  EventBindingRef,
  SoundControllerBindingRef,
]);
export type BindingRefInput = T.Static<typeof BindingRef>;

export const DtExpr = T.Object({
  type: T.Literal("dt"),
});

export const RecursiveScalarExprRef = T.Ref("ScalarExpr");

export const ScalarAddExpr = T.Object({
  type: T.Literal("add"),
  left: RecursiveScalarExprRef,
  right: RecursiveScalarExprRef,
});

export const ScalarSubExpr = T.Object({
  type: T.Literal("sub"),
  left: RecursiveScalarExprRef,
  right: RecursiveScalarExprRef,
});

export const ScalarMulExpr = T.Object({
  type: T.Literal("mul"),
  left: RecursiveScalarExprRef,
  right: RecursiveScalarExprRef,
});

export const ScalarDivExpr = T.Object({
  type: T.Literal("div"),
  left: RecursiveScalarExprRef,
  right: RecursiveScalarExprRef,
});

export const ScalarExpr = T.Union(
  [
    T.Number(),
    BindingRef,
    DtExpr,
    ScalarAddExpr,
    ScalarSubExpr,
    ScalarMulExpr,
    ScalarDivExpr,
  ],
  {
    $id: "ScalarExpr",
  },
);
export type ScalarExprInput = T.Static<typeof ScalarExpr>;
export const ScalarExprRef = T.Ref("ScalarExpr");

export const Vec2ConstructorExpr = T.Object({
  type: T.Literal("vec2"),
  x: ScalarExprRef,
  y: ScalarExprRef,
});

export const Vec2ValueExpr = T.Union([Vec2, BindingRef, Vec2ConstructorExpr]);

export const UnitVec2Expr = T.Object({
  type: T.Literal("unit"),
  value: Vec2ValueExpr,
});

export const ScaleVec2Expr = T.Object({
  type: T.Literal("scale"),
  value: T.Union([Vec2ValueExpr, UnitVec2Expr]),
  by: ScalarExprRef,
});

export const Vec2Expr = T.Union([Vec2ValueExpr, UnitVec2Expr, ScaleVec2Expr]);
export type Vec2ExprInput = T.Static<typeof Vec2Expr>;
export type Vec2Input = T.Static<typeof Vec2>;
export const Anchor = T.Union([
  T.Literal("center"),
  T.Literal("topleft"),
  T.Literal("topright"),
  T.Literal("bottomleft"),
  T.Literal("bottomright"),
]);
export type AnchorInput = T.Static<typeof Anchor>;
