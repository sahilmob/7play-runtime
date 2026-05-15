import {
  isDragEnd3DEvent,
  isDragMove3DEvent,
  isDragStart3DEvent,
  isTouchStart3DEvent,
  isUpdate3DEvent,
  type Entity,
} from "@/generated/ast";
import { lower3DStatements } from "@/three-d/lowering";
import { generateSystem } from "./systems";
import type { ThreeJsGenerationCtx } from "./shared";

export function generateUpdateEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isUpdate3DEvent(event)) {
    return undefined;
  }

  return lower3DStatements(event.callbacks ?? [])
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}

export function generateTouchStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isTouchStart3DEvent(event)) {
    return undefined;
  }

  return lower3DStatements(event.callbacks ?? [])
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}

export function generateDragStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isDragStart3DEvent(event)) {
    return undefined;
  }

  return lower3DStatements(event.callbacks ?? [])
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}

export function generateDragMoveEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isDragMove3DEvent(event)) {
    return undefined;
  }

  return lower3DStatements(event.callbacks ?? [])
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}

export function generateDragEndEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isDragEnd3DEvent(event)) {
    return undefined;
  }

  return lower3DStatements(event.callbacks ?? [])
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}
