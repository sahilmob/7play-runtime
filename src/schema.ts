import T from "typebox";

export const SpriteComp = T.Object({
  spriteId: T.String(),
  type: T.Literal("sprite"),
});

export const PosComp = T.Object({
  type: T.Literal("pos"),
  x: T.Number(),
  y: T.Number(),
});

export const BindingRef = T.Object({
  type: T.Literal("binding-ref"),
  entityId: T.String(),
  path: T.Array(T.String(), {
    minItems: 1,
  }),
});

export const Component = T.Union([SpriteComp, PosComp]);
export type ComponentInput = T.Static<typeof Component>;

const SystemArg = T.Union([T.String(), T.Number(), T.Boolean(), BindingRef]);

const DebugLogSystem = T.Object({
  type: T.Literal("debug-log"),
  args: T.Array(SystemArg, {
    default: [],
    title: "Array of debug-log arguments",
  }),
});

const System = T.Union([DebugLogSystem]);

const OnKeyPressEvt = T.Object({
  type: T.Literal("onKeyPress"),
  key: T.String(),
  callbacks: T.Array(
    T.Object({
      name: T.String(),
      args: T.Object({}),
    }),
  ),
});

const Sprite = T.Object({
  id: T.String(),
  name: T.String(),
  src: T.String(),
});

const Entity = T.Object({
  id: T.String(),
  name: T.String(),
  systems: T.Optional(T.Array(System)),
  components: T.Optional(T.Array(Component)),
  events: T.Optional(T.Array(T.Union([OnKeyPressEvt]))),
});

export const Schema = T.Object(
  {
    root: T.Optional(
      T.Object({
        background: T.Optional(T.String()),
      }),
    ),
    entities: T.Optional(
      T.Array(Entity, {
        uniqueItemProperties: ["id"],
      }),
    ),
    systems: T.Optional(T.Array(System)),
    sprites: T.Optional(
      T.Array(Sprite, {
        uniqueItemProperties: ["id", "name"],
      }),
    ),
  },
  {
    spriteReferencesExist: true,
    bindingReferencesExist: true,
  },
);
