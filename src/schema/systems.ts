import T from "typebox";
import {
  BindingRef,
  BooleanExprRef,
  ScalarExprRef,
  SoundControllerBindingRef,
  StringExprRef,
  Vec2Expr,
} from "./types";

const SystemArg = T.Union([
  StringExprRef,
  BooleanExprRef,
  ScalarExprRef,
  Vec2Expr,
]);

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
  target: BindingRef,
  value: T.Union([BooleanExprRef, ScalarExprRef, Vec2Expr, StringExprRef]),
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

const SoundControllerSystem = T.Object({
  id: T.String(),
  type: T.Literal("sound-controller"),
  soundId: T.String(),
  loop: T.Optional(T.Boolean()),
  paused: T.Optional(T.Boolean()),
  volume: T.Optional(T.Number()),
  speed: T.Optional(T.Number()),
});

const ResumeSoundSystem = T.Object({
  type: T.Literal("resume-sound"),
  controller: SoundControllerBindingRef,
});

const PauseSoundSystem = T.Object({
  type: T.Literal("pause-sound"),
  controller: SoundControllerBindingRef,
});

const ToggleSoundSystem = T.Object({
  type: T.Literal("toggle-sound"),
  controller: SoundControllerBindingRef,
});

const PlaySoundOnceSystem = T.Object({
  type: T.Literal("play-sound-once"),
  soundId: T.String(),
  loop: T.Optional(T.Boolean()),
  paused: T.Optional(T.Boolean()),
  volume: T.Optional(T.Number()),
  speed: T.Optional(T.Number()),
  detune: T.Optional(T.Number()),
});

const DrawRectSystem = T.Object({
  type: T.Literal("draw-rect"),
  pos: Vec2Expr,
  width: ScalarExprRef,
  height: ScalarExprRef,
  color: T.Optional(T.String()),
});

const CallSystem = T.Object({
  type: T.Literal("call"),
  target: BindingRef,
  args: T.Array(SystemArg, {
    default: [],
  }),
});

export const System = T.Union([
  DebugLogSystem,
  KaboomSystem,
  MoveSystem,
  RotateSystem,
  SetSystem,
  ConstantVelocitySystem,
  SpinSystem,
  ArrowKeysMovementSystem,
  ResumeSoundSystem,
  SoundControllerSystem,
  PauseSoundSystem,
  ToggleSoundSystem,
  PlaySoundOnceSystem,
  DrawRectSystem,
  CallSystem,
]);
