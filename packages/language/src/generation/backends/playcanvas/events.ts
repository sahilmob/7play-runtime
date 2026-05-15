import { generateSystemBlock } from "@/generation/backends/playcanvas/systems";
import {
  APP_BINDING,
  CANVAS_BINDING,
  ROOT_BINDING,
  type PlayCanvasGenerationCtx,
  getEntityBinding,
} from "@/generation/backends/playcanvas/shared";
import { indentBlock } from "@/generation/utils";
import {
  isTouchStart3DEvent,
  isUpdate3DEvent,
  type Enter3DEvent,
  type Exit3DEvent,
} from "@/generated/ast";
import { toIdentifier } from "@/lib/helpers";

export function generateEvents(ctx: PlayCanvasGenerationCtx): string {
  const results: string[] = [];
  for (const event of ctx.entity.events) {
    if (event.$type === "Enter3DEvent") {
      results.push(buildEnterEventHandler(ctx, event as Enter3DEvent));
      continue;
    }

    if (event.$type === "Exit3DEvent") {
      results.push(buildExitEventHandler(ctx, event as Exit3DEvent));
      continue;
    }

    if (isTouchStart3DEvent(event)) {
      const eventSource = generateSystemBlock(event.callbacks, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      });
      const entityBinding = getEntityBinding(ctx.entity);
      if (entityBinding !== ROOT_BINDING) {
        ctx.helperRegistry.add("touch-raycast");
      }
      const gatedBody =
        entityBinding === ROOT_BINDING
          ? eventSource
          : `if (!__eventRaycastHitsEntity(__event, ${entityBinding})) {\n  return;\n}\n${eventSource}`;
      results.push(
        `${CANVAS_BINDING}.addEventListener("pointerdown", (__event) => {\n${indentBlock(gatedBody)}\n})`,
      );
      continue;
    }

    if (isUpdate3DEvent(event)) {
      const eventSource = generateSystemBlock(event.callbacks, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      });
      results.push(`${APP_BINDING}.on("update", () => {\n${indentBlock(eventSource)}\n})`);
    }
  }

  return results.join(";\n");
}

function buildEnterEventHandler(ctx: PlayCanvasGenerationCtx, event: Enter3DEvent): string {
  ctx.helperRegistry.add("overlap");
  const entityBinding = getEntityBinding(ctx.entity);
  const overlapStateBinding = getOverlapStateBinding(ctx.entity, event.name);
  const eventSource = generateSystemBlock(event.callbacks, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });

  return [
    `const ${overlapStateBinding} = { active: false };`,
    `${APP_BINDING}.on("update", () => {`,
    indentBlock(
      [
        `const __isOverlapping = __entitiesOverlap(${entityBinding}, ${event.target.$refText});`,
        `if (__isOverlapping && !${overlapStateBinding}.active) {`,
        indentBlock(`${overlapStateBinding}.active = true;\n${eventSource}`),
        `  return;`,
        `}`,
        `if (!__isOverlapping) {`,
        indentBlock(`${overlapStateBinding}.active = false;`),
        `}`,
      ].join("\n"),
    ),
    `})`,
  ].join("\n");
}

function buildExitEventHandler(ctx: PlayCanvasGenerationCtx, event: Exit3DEvent): string {
  ctx.helperRegistry.add("overlap");
  const entityBinding = getEntityBinding(ctx.entity);
  const overlapStateBinding = getOverlapStateBinding(ctx.entity, event.name);
  const eventSource = generateSystemBlock(event.callbacks, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });

  return [
    `const ${overlapStateBinding} = { active: false };`,
    `${APP_BINDING}.on("update", () => {`,
    indentBlock(
      [
        `const __isOverlapping = __entitiesOverlap(${entityBinding}, ${event.target.$refText});`,
        `if (__isOverlapping) {`,
        indentBlock(`${overlapStateBinding}.active = true;\nreturn;`),
        `}`,
        `if (!${overlapStateBinding}.active) {`,
        indentBlock(`return;`),
        `}`,
        `${overlapStateBinding}.active = false;`,
        eventSource,
      ].join("\n"),
    ),
    `})`,
  ].join("\n");
}

function getOverlapStateBinding(
  entity: PlayCanvasGenerationCtx["entity"],
  eventName: string,
): string {
  return `__overlapState_${toIdentifier(getEntityBinding(entity))}_${toIdentifier(eventName)}`;
}
