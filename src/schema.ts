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
  anchor: T.Union([Vec2, Anchor]),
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

export const Component = T.Union([SpriteComp, PosComp, AnchorComp]);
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

const System = T.Union([DebugLogSystem, KaboomSystem, DestroySystem]);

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

const Event = T.Union([OnKeyPressEvt, onUpdateEvt]);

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
