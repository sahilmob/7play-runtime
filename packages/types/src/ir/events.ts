import type { InputKey, NodeBase } from "@/ir/shared";
import type { Statement } from "@/ir/statements";

export type OnUpdateEvent = NodeBase<"OnUpdateEvent"> & {
  id: string;
  callbacks: Statement[];
};

export type OnTouchStartEvent = NodeBase<"OnTouchStartEvent"> & {
  id: string;
  callbacks: Statement[];
};

export type OnDrawEvent = NodeBase<"OnDrawEvent"> & {
  id: string;
  callbacks: Statement[];
};

export type OnKeyPressEvent = NodeBase<"OnKeyPressEvent"> & {
  id: string;
  key: InputKey;
  callbacks: Statement[];
};

export type OnKeyPressRepeatEvent = NodeBase<"OnKeyPressRepeatEvent"> & {
  id: string;
  key: InputKey;
  callbacks: Statement[];
};

export type OnKeyDownEvent = NodeBase<"OnKeyDownEvent"> & {
  id: string;
  key: InputKey;
  callbacks: Statement[];
};

export type Event =
  | OnUpdateEvent
  | OnTouchStartEvent
  | OnDrawEvent
  | OnKeyPressEvent
  | OnKeyPressRepeatEvent
  | OnKeyDownEvent;
