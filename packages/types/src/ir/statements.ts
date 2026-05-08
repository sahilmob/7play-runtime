import {
  Vec2Expression,
  ValueExpression,
  ScalarExpression,
  BooleanExpression,
} from "@/ir/expressions";
import type { NodeBase } from "@/ir/shared";
import type { BindingRef, SoundControllerBindingRef } from "@/ir/references";

export type DebugLogStatement = NodeBase<"DebugLogStatement"> & {
  args: ValueExpression[];
};

export type KaboomStatement = NodeBase<"KaboomStatement"> & {
  position: Vec2Expression;
};

export type MoveStatement = NodeBase<"MoveStatement"> & {
  by: Vec2Expression;
  entityId?: string;
};

export type RotateStatement = NodeBase<"RotateStatement"> & {
  by: ScalarExpression;
  entityId?: string;
};

export type ConstantVelocityStatement = NodeBase<"ConstantVelocityStatement"> & {
  velocity: Vec2Expression;
  entityId?: string;
};

export type SpinStatement = NodeBase<"SpinStatement"> & {
  speed: ScalarExpression;
  entityId?: string;
};

export type ArrowKeysMovementStatement = NodeBase<"ArrowKeysMovementStatement"> & {
  speed: ScalarExpression;
  entityId?: string;
};

export type SetStatement = NodeBase<"SetStatement"> & {
  target: BindingRef;
  value: ValueExpression;
};

export type LetStatement = NodeBase<"LetStatement"> & {
  id: string;
  value: ValueExpression;
};

export type IfStatement = NodeBase<"IfStatement"> & {
  condition: BooleanExpression;
  then: Statement[];
  else?: Statement[];
};

export type CallStatement = NodeBase<"CallStatement"> & {
  target: BindingRef;
  args: ValueExpression[];
};

export type SetVolumeStatement = NodeBase<"SetVolumeStatement"> & {
  value: ScalarExpression;
};

export type SoundControllerStatement = NodeBase<"SoundControllerStatement"> & {
  id: string;
  soundId: string;
  loop?: boolean;
  paused?: boolean;
  volume?: number;
  speed?: number;
};

export type ResumeSoundStatement = NodeBase<"ResumeSoundStatement"> & {
  controller: SoundControllerBindingRef;
};

export type PauseSoundStatement = NodeBase<"PauseSoundStatement"> & {
  controller: SoundControllerBindingRef;
};

export type ToggleSoundStatement = NodeBase<"ToggleSoundStatement"> & {
  controller: SoundControllerBindingRef;
};

export type PlaySoundOnceStatement = NodeBase<"PlaySoundOnceStatement"> & {
  soundId: string;
  loop?: boolean;
  paused?: boolean;
  volume?: number;
  speed?: number;
  detune?: number;
};

export type DrawRectStatement = NodeBase<"DrawRectStatement"> & {
  pos: Vec2Expression;
  width: ScalarExpression;
  height: ScalarExpression;
  color?: string;
};

export type Statement =
  | DebugLogStatement
  | KaboomStatement
  | MoveStatement
  | RotateStatement
  | ConstantVelocityStatement
  | SpinStatement
  | ArrowKeysMovementStatement
  | LetStatement
  | SetStatement
  | IfStatement
  | CallStatement
  | SetVolumeStatement
  | SoundControllerStatement
  | ResumeSoundStatement
  | PauseSoundStatement
  | ToggleSoundStatement
  | PlaySoundOnceStatement
  | DrawRectStatement;
