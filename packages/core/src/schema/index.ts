import T from "typebox";
import { System, SystemRef } from "./systems";
import { Component } from "./components";

const EvtCallback = SystemRef;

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

const OnKeyPressRepeatEvt = T.Object({
  id: T.String(),
  type: T.Literal("onKeyPressRepeat"),
  key: T.String(),
  callbacks: T.Array(EvtCallback),
});

const OnTouchStartEvt = T.Object({
  id: T.String(),
  type: T.Literal("onTouchStart"),
  callbacks: T.Array(EvtCallback),
});

const OnDrawEvt = T.Object({
  id: T.String(),
  type: T.Literal("onDraw"),
  callbacks: T.Array(EvtCallback),
});

const Event = T.Union([
  OnKeyPressEvt,
  OnKeyDownEvt,
  OnKeyPressRepeatEvt,
  OnTouchStartEvt,
  OnDrawEvt,
  onUpdateEvt,
]);

const Sprite = T.Object({
  id: T.String(),
  name: T.String(),
  src: T.String(),
});

const Sound = T.Object({
  id: T.String(),
  name: T.String(),
  src: T.String(),
});

const BitmapFont = T.Object({
  id: T.String(),
  name: T.String(),
  src: T.String(),
  gridW: T.Number({
    exclusiveMinimum: 0,
  }),
  gridH: T.Number({
    exclusiveMinimum: 0,
  }),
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
    systems: T.Optional(T.Array(SystemRef)),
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
        backgroundAudio: T.Optional(T.Boolean()),
      }),
    ),
    root: Entity,
    sprites: T.Optional(
      T.Array(Sprite, {
        uniqueItemProperties: ["id"],
      }),
    ),
    sounds: T.Optional(
      T.Array(Sound, {
        uniqueItemProperties: ["id"],
      }),
    ),
    bitmapFonts: T.Optional(
      T.Array(BitmapFont, {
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

export { Event };
export { System } from "./systems";
export { BooleanExpr, ScalarExpr, StringExpr, Vec2Expr } from "./types";
