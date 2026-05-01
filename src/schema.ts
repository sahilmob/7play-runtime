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

export const Schema = T.Object({
  root: T.Object({
    background: T.Optional(T.String()),
  }),
  entities: T.Array(
    T.Object({
      id: T.Number(),
      name: T.String(),
      components: T.Array(T.Union([SpriteComp, PosComp])),
      events: T.Array(T.Union([OnKeyPressEvt])),
    }),
  ),
  sprites: T.Array(Sprite),
});
