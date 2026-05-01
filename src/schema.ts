import T from "typebox";

const SpriteComp = T.Object({
  name: T.String(),
  type: T.Literal("sprite"),
});

const PosComp = T.Object({
  type: T.Literal("pos"),
  x: T.Number(),
  y: T.Number(),
});

const Component = T.Union([SpriteComp, PosComp]);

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
  components: T.Optional(T.Array(Component)),
  events: T.Optional(T.Array(T.Union([OnKeyPressEvt]))),
});

export const Schema = T.Object({
  root: T.Optional(
    T.Object({
      background: T.Optional(T.String()),
    }),
  ),
  entities: T.Optional(T.Array(Entity)),
  sprites: T.Optional(T.Array(Sprite)),
});
