import { type Enter3DEvent, type Entity, type Exit3DEvent, type Statement } from "@/generated/ast";
import { toIdentifier } from "@/lib/helpers";
import { lower3DStatements } from "@/three-d/lowering/statements";
import { generateSystem } from "./systems";
import type { ThreeJsGenerationCtx } from "./shared";

export function generateUpdateEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  switch (event.$type) {
    case "Update3DEvent":
      return generateCallbacks(binding, event.callbacks ?? [], ctx);
    case "Enter3DEvent": {
      const enterEvent = event as Enter3DEvent;
      return buildEnterEventBody(
        binding,
        enterEvent.name,
        enterEvent.target.$refText,
        enterEvent.callbacks ?? [],
        ctx,
      );
    }
    case "Exit3DEvent": {
      const exitEvent = event as Exit3DEvent;
      return buildExitEventBody(
        binding,
        exitEvent.name,
        exitEvent.target.$refText,
        exitEvent.callbacks ?? [],
        ctx,
      );
    }
    default:
      return undefined;
  }
}

export function generateTouchStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "TouchStart3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx);
}

export function generateDragStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "DragStart3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx);
}

export function generateDragMoveEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "DragMove3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx);
}

export function generateDragEndEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "DragEnd3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx);
}

export function generateOverlapLifecycleEventDeclaration(
  binding: string,
  event: Entity["events"][number],
): string | undefined {
  switch (event.$type) {
    case "Enter3DEvent":
    case "Exit3DEvent":
      return `const ${getOverlapStateBinding(binding, event.name)} = { active: false };`;
    default:
      return undefined;
  }
}

function generateCallbacks(
  binding: string,
  callbacks: Statement[],
  ctx: ThreeJsGenerationCtx,
): string {
  return lower3DStatements(callbacks, ctx.entity)
    .map((statement) =>
      generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean)
    .join("\n");
}

function buildEnterEventBody(
  binding: string,
  name: string,
  target: string,
  callbacks: Statement[],
  ctx: ThreeJsGenerationCtx,
): string {
  const overlapStateBinding = getOverlapStateBinding(binding, name);
  const overlapCheckBinding = getOverlapCheckBinding(binding, name);
  const callbackBody = generateCallbacks(binding, callbacks, ctx);

  return `const ${overlapCheckBinding} = __entitiesOverlap(${binding}, ${target});
if (${overlapCheckBinding} && !${overlapStateBinding}.active) {
  ${overlapStateBinding}.active = true;
  ${callbackBody}
} else if (!${overlapCheckBinding}) {
  ${overlapStateBinding}.active = false;
}`;
}

function buildExitEventBody(
  binding: string,
  name: string,
  target: string,
  callbacks: Statement[],
  ctx: ThreeJsGenerationCtx,
): string {
  const overlapStateBinding = getOverlapStateBinding(binding, name);
  const overlapCheckBinding = getOverlapCheckBinding(binding, name);
  const callbackBody = generateCallbacks(binding, callbacks, ctx);

  return `const ${overlapCheckBinding} = __entitiesOverlap(${binding}, ${target});
if (${overlapCheckBinding}) {
  ${overlapStateBinding}.active = true;
} else if (${overlapStateBinding}.active) {
  ${overlapStateBinding}.active = false;
  ${callbackBody}
}`;
}

function getOverlapStateBinding(binding: string, eventName: string): string {
  return `__overlapState_${toIdentifier(binding)}_${toIdentifier(eventName)}`;
}

function getOverlapCheckBinding(binding: string, eventName: string): string {
  return `__isOverlapping_${toIdentifier(binding)}_${toIdentifier(eventName)}`;
}
