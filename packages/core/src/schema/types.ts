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

export const LocalBindingRef = T.Object({
  localId: T.String(),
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
  LocalBindingRef,
]);
export type BindingRefInput = T.Static<typeof BindingRef>;

export const DtExpr = T.Object({
  type: T.Literal("dt"),
});

export const WidthExpr = T.Object({
  type: T.Literal("width"),
});

export const HeightExpr = T.Object({
  type: T.Literal("height"),
});

export const CenterExpr = T.Object({
  type: T.Literal("center"),
});

export const IsKeyDownExpr = T.Object({
  type: T.Literal("is-key-down"),
  key: T.String(),
});

export const RecursiveBooleanExprRef = T.Ref("BooleanExpr");
export const RecursiveScalarExprRef = T.Ref("ScalarExpr");
export const RecursiveStringExprRef = T.Ref("StringExpr");
export const RecursiveVec2ExprRef = T.Ref("Vec2Expr");

export const BooleanNotExpr = T.Object({
  type: T.Literal("not"),
  value: RecursiveBooleanExprRef,
});

export const BooleanScalarComparisonExpr = T.Object({
  type: T.Union([
    T.Literal("eq"),
    T.Literal("ne"),
    T.Literal("gt"),
    T.Literal("gte"),
    T.Literal("lt"),
    T.Literal("lte"),
  ]),
  left: RecursiveScalarExprRef,
  right: RecursiveScalarExprRef,
});

export const CallArg = T.Union([
  RecursiveStringExprRef,
  RecursiveBooleanExprRef,
  RecursiveScalarExprRef,
  RecursiveVec2ExprRef,
]);
export type CallArgInput = T.Static<typeof CallArg>;

export const ValueCallExpr = T.Object({
  type: T.Literal("call"),
  target: BindingRef,
  args: T.Array(CallArg, {
    default: [],
  }),
});

export const BooleanExpr = T.Union(
  [
    T.Boolean(),
    BindingRef,
    IsKeyDownExpr,
    BooleanNotExpr,
    BooleanScalarComparisonExpr,
    ValueCallExpr,
  ],
  {
    $id: "BooleanExpr",
  },
);
export type BooleanExprInput = T.Static<typeof BooleanExpr>;
export const BooleanExprRef = T.Ref("BooleanExpr");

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
    WidthExpr,
    HeightExpr,
    ScalarAddExpr,
    ScalarSubExpr,
    ScalarMulExpr,
    ScalarDivExpr,
    ValueCallExpr,
  ],
  {
    $id: "ScalarExpr",
  },
);
export type ScalarExprInput = T.Static<typeof ScalarExpr>;
export const ScalarExprRef = T.Ref("ScalarExpr");

export const StringConcatExpr = T.Object({
  type: T.Literal("concat"),
  parts: T.Array(RecursiveStringExprRef, {
    minItems: 1,
  }),
});

export const StringIfExpr = T.Object({
  type: T.Literal("if"),
  condition: BooleanExprRef,
  then: RecursiveStringExprRef,
  else: RecursiveStringExprRef,
});

export const StringFixedExpr = T.Object({
  type: T.Literal("fixed"),
  value: ScalarExprRef,
  digits: T.Number({
    minimum: 0,
  }),
});

export const StringExpr = T.Union(
  [
    T.String(),
    BindingRef,
    StringConcatExpr,
    StringIfExpr,
    StringFixedExpr,
    ValueCallExpr,
  ],
  {
    $id: "StringExpr",
  },
);
export type StringExprInput = T.Static<typeof StringExpr>;
export const StringExprRef = T.Ref("StringExpr");

export const Vec2ConstructorExpr = T.Object({
  type: T.Literal("vec2"),
  x: ScalarExprRef,
  y: ScalarExprRef,
});

export const Vec2ValueExpr = T.Union([
  Vec2,
  BindingRef,
  Vec2ConstructorExpr,
  CenterExpr,
  ValueCallExpr,
]);

export const UnitVec2Expr = T.Object({
  type: T.Literal("unit"),
  value: RecursiveVec2ExprRef,
});

export const ScaleVec2Expr = T.Object({
  type: T.Literal("scale"),
  value: RecursiveVec2ExprRef,
  by: ScalarExprRef,
});

export const Vec2Expr = T.Union(
  [Vec2ValueExpr, UnitVec2Expr, ScaleVec2Expr],
  {
    $id: "Vec2Expr",
  },
);
export type Vec2ExprInput = T.Static<typeof Vec2Expr>;
export const Vec2ExprRef = T.Ref("Vec2Expr");
export type Vec2Input = T.Static<typeof Vec2>;
export const Anchor = T.Union([
  T.Literal("center"),
  T.Literal("topleft"),
  T.Literal("topright"),
  T.Literal("bottomleft"),
  T.Literal("bottomright"),
]);
export type AnchorInput = T.Static<typeof Anchor>;
