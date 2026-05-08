import type { NodeBase, BindingPathSegment } from "@/ir/shared";

export type EntityBindingRef = NodeBase<"EntityBindingRef"> & {
  entityId: string;
  path?: BindingPathSegment[];
};

export type EventBindingRef = NodeBase<"EventBindingRef"> & {
  eventId: string;
  path?: BindingPathSegment[];
};

export type SoundControllerBindingRef = NodeBase<"SoundControllerBindingRef"> & {
  soundControllerId: string;
  path?: BindingPathSegment[];
};

export type LocalBindingRef = NodeBase<"LocalBindingRef"> & {
  localId: string;
  path?: BindingPathSegment[];
};

export type BindingRef =
  | EntityBindingRef
  | EventBindingRef
  | SoundControllerBindingRef
  | LocalBindingRef;
