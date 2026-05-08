import T from "typebox";
import {
  BindingRef,
  BooleanExprRef,
  CallArg,
  ScalarExprRef,
  SoundControllerBindingRef,
  StringExprRef,
  Vec2ExprRef,
} from "./types";

const DebugLogSystem = T.Object({
  type: T.Literal("debug-log"),
  args: T.Array(CallArg, {
    default: [],
  }),
});

const KaboomSystem = T.Object({
  type: T.Literal("kaboom"),
  args: T.Array(CallArg, {
    minItems: 1,
  }),
});

const MoveSystem = T.Object({
  type: T.Literal("move"),
  entityId: T.Optional(T.String()),
  by: Vec2ExprRef,
});

const RotateSystem = T.Object({
  type: T.Literal("rotate"),
  entityId: T.Optional(T.String()),
  by: ScalarExprRef,
});

const SetSystem = T.Object({
  type: T.Literal("set"),
  target: BindingRef,
  value: T.Union([BooleanExprRef, ScalarExprRef, Vec2ExprRef, StringExprRef]),
});

const LetSystem = T.Object({
  type: T.Literal("let"),
  id: T.String(),
  value: T.Union([BooleanExprRef, ScalarExprRef, Vec2ExprRef, StringExprRef]),
});

const ConstantVelocitySystem = T.Object({
  type: T.Literal("constant-velocity"),
  entityId: T.Optional(T.String()),
  velocity: Vec2ExprRef,
});

const SpinSystem = T.Object({
  type: T.Literal("spin"),
  entityId: T.Optional(T.String()),
  speed: ScalarExprRef,
});

const ArrowKeysMovementSystem = T.Object({
  type: T.Literal("arrow-keys-movement"),
  entityId: T.Optional(T.String()),
  speed: ScalarExprRef,
});

const SetVolumeSystem = T.Object({
  type: T.Literal("set-volume"),
  value: ScalarExprRef,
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
  pos: Vec2ExprRef,
  width: ScalarExprRef,
  height: ScalarExprRef,
  color: T.Optional(T.String()),
});

const RecursiveSystemRef = T.Ref("System");

const CallSystem = T.Object({
  type: T.Literal("call"),
  target: BindingRef,
  args: T.Optional(
    T.Array(CallArg, {
      default: [],
    }),
  ),
});

const IfSystem = T.Object({
  type: T.Literal("if"),
  condition: BooleanExprRef,
  then: T.Array(RecursiveSystemRef, {
    default: [],
  }),
  else: T.Optional(
    T.Array(RecursiveSystemRef, {
      default: [],
    }),
  ),
});

export const System = T.Union(
  [
    DebugLogSystem,
    KaboomSystem,
    MoveSystem,
    RotateSystem,
    SetSystem,
    LetSystem,
    ConstantVelocitySystem,
    SpinSystem,
    ArrowKeysMovementSystem,
    SetVolumeSystem,
    ResumeSoundSystem,
    SoundControllerSystem,
    PauseSoundSystem,
    ToggleSoundSystem,
    PlaySoundOnceSystem,
    DrawRectSystem,
    CallSystem,
    IfSystem,
  ],
  {
    $id: "System",
  },
);

export const SystemRef = T.Ref("System");
