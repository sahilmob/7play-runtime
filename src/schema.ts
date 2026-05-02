import T from "typebox";

export const Vec2 = T.Object({
  x: T.Number(),
  y: T.Number(),
});
export type Vec2Input = T.Static<typeof Vec2>;
export const Anchor = T.Union([T.Literal("center")]);
export type AnchorInput = T.Static<typeof Anchor>;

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

export const BindingRef = T.Union([EntityBindingRef, EventBindingRef]);
export type BindingRefInput = T.Static<typeof BindingRef>;

export const DtExpr = T.Object({
  type: T.Literal("dt"),
});

const RecursiveScalarExprRef = T.Ref("ScalarExpr");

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
const ScalarExprRef = T.Ref("ScalarExpr");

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

const SystemArg = T.Union([T.String(), T.Boolean(), ScalarExprRef, Vec2Expr]);

const DebugLogSystem = T.Object({
  type: T.Literal("debug-log"),
  args: T.Array(SystemArg, {
    default: [],
  }),
});

const KaboomSystem = T.Object({
  type: T.Literal("kaboom"),
  args: T.Array(SystemArg, {
    minItems: 1,
  }),
});

const DestroySystem = T.Object({
  type: T.Literal("destroy"),
  args: EntityBindingRef,
});

const MoveSystem = T.Object({
  type: T.Literal("move"),
  entityId: T.String(),
  by: Vec2Expr,
});

const RotateSystem = T.Object({
  type: T.Literal("rotate"),
  entityId: T.String(),
  by: ScalarExprRef,
});

const SetSystem = T.Object({
  type: T.Literal("set"),
  target: EntityBindingRef,
  value: T.Union([ScalarExprRef, Vec2Expr]),
});

const ConstantVelocitySystem = T.Object({
  type: T.Literal("constant-velocity"),
  entityId: T.String(),
  velocity: Vec2Expr,
});

const SpinSystem = T.Object({
  type: T.Literal("spin"),
  entityId: T.String(),
  speed: ScalarExprRef,
});

const ArrowKeysMovementSystem = T.Object({
  type: T.Literal("arrow-keys-movement"),
  entityId: T.String(),
  speed: ScalarExprRef,
});

const System = T.Union([
  DebugLogSystem,
  KaboomSystem,
  DestroySystem,
  MoveSystem,
  RotateSystem,
  SetSystem,
  ConstantVelocitySystem,
  SpinSystem,
  ArrowKeysMovementSystem,
]);

const EvtCallback = T.Union([System, BindingRef]);

const onUpdateEvt = T.Object({
  id: T.String(),
  type: T.Literal("onUpdate"),
  callbacks: T.Array(EvtCallback),
});

const OnKeyPressEvt = T.Object({
  id: T.String(),
  type: T.Literal("onKeyPress"),
  key: T.String(),
  callbacks: T.Array(EvtCallback),
});

const OnKeyDownEvt = T.Object({
  id: T.String(),
  type: T.Literal("onKeyDown"),
  key: T.String(),
  callbacks: T.Array(EvtCallback),
});

const Event = T.Union([OnKeyPressEvt, OnKeyDownEvt, onUpdateEvt]);

const Sprite = T.Object({
  id: T.String(),
  name: T.String(),
  src: T.String(),
});

export const Entity = T.Object(
  {
    id: T.String(),
    name: T.String(),
    children: T.Optional(
      T.Array(T.Ref("Entity"), {
        uniqueItemProperties: ["id"],
      }),
    ),
    events: T.Optional(T.Array(Event)),
    systems: T.Optional(T.Array(System)),
    components: T.Optional(T.Array(Component)),
  },
  {
    $id: "Entity",
  },
);
export type EntityInput = T.Static<typeof Entity>;

export const Schema = T.Object(
  {
    gameOptions: T.Optional(
      T.Object({
        background: T.Optional(T.String()),
      }),
    ),
    root: Entity,
    sprites: T.Optional(
      T.Array(Sprite, {
        uniqueItemProperties: ["id"],
      }),
    ),
  },
  {
    entityIdsUnique: true,
    spriteReferencesExist: true,
    bindingReferencesExist: true,
  },
);
