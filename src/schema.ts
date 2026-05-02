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

export const Component = T.Union([SpriteComp, PosComp, AnchorComp, RotateComp]);
export type ComponentInput = T.Static<typeof Component>;

const SystemArg = T.Union([T.String(), T.Number(), T.Boolean(), BindingRef]);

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
  by: T.Union([Vec2, BindingRef]),
});

const RotateSystem = T.Object({
  type: T.Literal("rotate"),
  entityId: T.String(),
  by: T.Number(),
});

const ConstantVelocitySystem = T.Object({
  type: T.Literal("constant-velocity"),
  entityId: T.String(),
  velocity: T.Union([Vec2, BindingRef]),
});

const SpinSystem = T.Object({
  type: T.Literal("spin"),
  entityId: T.String(),
  speed: T.Number(),
});

const ArrowKeysMovementSystem = T.Object({
  type: T.Literal("arrow-keys-movement"),
  entityId: T.String(),
  speed: T.Number(),
});

const System = T.Union([
  DebugLogSystem,
  KaboomSystem,
  DestroySystem,
  MoveSystem,
  RotateSystem,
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
