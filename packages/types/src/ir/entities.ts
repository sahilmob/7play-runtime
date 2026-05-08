import type { Component } from "@/ir/components";
import type { Event } from "@/ir/events";
import type { Statement } from "@/ir/statements";
import type { NodeBase } from "@/ir/shared";

export type Entity = NodeBase<"Entity"> & {
  id: string;
  name: string;
  children?: Entity[];
  events?: Event[];
  systems?: Statement[];
  components?: Component[];
};
