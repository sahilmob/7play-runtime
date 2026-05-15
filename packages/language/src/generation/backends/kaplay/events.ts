import { generateSystem } from "@/generation/backends/kaplay/systems";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  isDragEndEvent,
  isDragMoveEvent,
  isDragStartEvent,
  isDrawEvent,
  isKeyDownEvent,
  isKeyPressEvent,
  isKeyPressRepeatEvent,
  isTouchStartEvent,
  isUpdateEvent,
  type Statement,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { stringify, toIdentifier } from "@/lib/helpers";

export function generateEvents(ctx: KaplayGenerationCtx) {
  const dragState = hasDragEvents(ctx)
    ? `const ${getDragStateBinding(ctx)} = { active: false };`
    : "";

  const handlers =
    ctx.entity.events
      ?.map((event) => {
        if (isKeyPressEvent(event)) {
          return buildEventHandler(
            ctx,
            event.name,
            "onKeyPress",
            [stringify(event.key)],
            event.callbacks,
          );
        } else if (isKeyDownEvent(event)) {
          return buildEventHandler(
            ctx,
            event.name,
            "onKeyDown",
            [stringify(event.key)],
            event.callbacks,
          );
        } else if (isKeyPressRepeatEvent(event)) {
          return buildEventHandler(
            ctx,
            event.name,
            "onKeyPressRepeat",
            [stringify(event.key)],
            event.callbacks,
          );
        } else if (isTouchStartEvent(event)) {
          return buildEventHandler(ctx, event.name, "onTouchStart", [], event.callbacks);
        } else if (isDragStartEvent(event)) {
          return buildDragStartEventHandler(ctx, event.name, event.callbacks);
        } else if (isDragMoveEvent(event)) {
          return buildDragMoveEventHandler(ctx, event.name, event.callbacks);
        } else if (isDragEndEvent(event)) {
          return buildDragEndEventHandler(ctx, event.name, event.callbacks);
        } else if (isDrawEvent(event)) {
          return buildEventHandler(ctx, event.name, "onDraw", [], event.callbacks);
        } else if (isUpdateEvent(event)) {
          return buildEventHandler(ctx, event.name, "onUpdate", [], event.callbacks);
        }
      })
      .join("\n") ?? "";

  return [dragState, handlers].filter(Boolean).join("\n");
}

function buildEventHandler(
  ctx: KaplayGenerationCtx,
  name: string,
  methodName: string,
  args: string[],
  callbacks: Statement[],
) {
  const callArgs = args.length > 0 ? `${args.join(", ")}, ` : "";
  const entityBinding = ctx.entity.name ?? ctx.parentBinding;
  const hiddenGuard =
    methodName === "onTouchStart" && ctx.entity.name
      ? `if (${entityBinding}.hidden) {\n${indentBlock("return;")}\n}\n`
      : "";

  return `const ${name} = ${entityBinding}.${methodName}(${callArgs}() => {
             ${hiddenGuard}${generateCallbacks(callbacks, ctx)}
         });`;
}

function buildDragStartEventHandler(
  ctx: KaplayGenerationCtx,
  name: string,
  callbacks: Statement[],
) {
  const dragStateBinding = getDragStateBinding(ctx);
  const entityBinding = ctx.entity.name ?? ctx.parentBinding;
  const hiddenGuard = ctx.entity.name
    ? `if (${entityBinding}.hidden) {\n${indentBlock("return;")}\n}\n`
    : "";

  return `const ${name} = ${entityBinding}.onTouchStart(() => {
             ${hiddenGuard}${dragStateBinding}.active = true;
             ${generateCallbacks(callbacks, ctx)}
         });`;
}

function buildDragMoveEventHandler(ctx: KaplayGenerationCtx, name: string, callbacks: Statement[]) {
  const dragStateBinding = getDragStateBinding(ctx);
  const hiddenGuard = ctx.entity.name
    ? `if (${ctx.entity.name}.hidden) {\n${indentBlock("return;")}\n}\n`
    : "";

  return `const ${name} = root.onTouchMove(() => {
             if (!${dragStateBinding}.active) {
${indentBlock("return;")}
             }
             ${hiddenGuard}${generateCallbacks(callbacks, ctx)}
         });`;
}

function buildDragEndEventHandler(ctx: KaplayGenerationCtx, name: string, callbacks: Statement[]) {
  const dragStateBinding = getDragStateBinding(ctx);
  const hiddenGuard = ctx.entity.name
    ? `if (${ctx.entity.name}.hidden) {\n${indentBlock("return;")}\n}\n`
    : "";

  return `const ${name} = root.onTouchEnd(() => {
             if (!${dragStateBinding}.active) {
${indentBlock("return;")}
             }
             ${dragStateBinding}.active = false;
             ${hiddenGuard}${generateCallbacks(callbacks, ctx)}
         });`;
}

function generateCallbacks(callbacks: Statement[], ctx: KaplayGenerationCtx) {
  return callbacks.map((callback) => generateSystem(callback, ctx)).join("\n");
}

function hasDragEvents(ctx: KaplayGenerationCtx): boolean {
  return (
    ctx.entity.events?.some(
      (event) => isDragStartEvent(event) || isDragMoveEvent(event) || isDragEndEvent(event),
    ) ?? false
  );
}

function getDragStateBinding(ctx: KaplayGenerationCtx): string {
  return `dragState_${toIdentifier(ctx.entity.name ?? ctx.parentBinding)}`;
}
