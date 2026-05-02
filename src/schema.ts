import T from "typebox";

const SpriteComp = T.Object({
  spriteId: T.String(),
  type: T.Literal("sprite"),
});

const PosComp = T.Object({
  type: T.Literal("pos"),
  x: T.Number(),
  y: T.Number(),
});

const Component = T.Union([SpriteComp, PosComp]);

const DebugLogSystem = T.Object({
  type: T.Literal("debug-log"),
  args: T.Array(T.String(), {
    default: [],
    title: "Array of string(s) of string like elements",
    examples: ["Hello world"],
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
  },
);
