import { generateSystem } from "@/generation/backends/kaplay/systems";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DrawEvent,
  type KeyDownEvent,
  type KeyPressEvent,
  type KeyPressRepeatEvent,
  type TouchStartEvent,
  type UpdateEvent,
  type Statement,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { stringify, toIdentifier } from "@/lib/helpers";
import { lower2DStatements } from "@/two-d/lowering";

export function generateEvents(ctx: KaplayGenerationCtx) {
  const dragState = hasDragEvents(ctx)
    ? `const ${getDragStateBinding(ctx)} = { active: false };`
    : "";

  const handlers =
    ctx.entity.events
      ?.map((event) => {
        switch (event.$type) {
          case "KeyPressEvent": {
            const keyPressEvent = event as KeyPressEvent;
            return buildEventHandler(
              ctx,
              keyPressEvent.name,
              "onKeyPress",
              [stringify(keyPressEvent.key)],
              keyPressEvent.callbacks,
            );
          }
          case "KeyDownEvent": {
            const keyDownEvent = event as KeyDownEvent;
            return buildEventHandler(
              ctx,
              keyDownEvent.name,
              "onKeyDown",
              [stringify(keyDownEvent.key)],
              keyDownEvent.callbacks,
            );
          }
          case "KeyPressRepeatEvent": {
            const keyPressRepeatEvent = event as KeyPressRepeatEvent;
            return buildEventHandler(
              ctx,
              keyPressRepeatEvent.name,
              "onKeyPressRepeat",
              [stringify(keyPressRepeatEvent.key)],
              keyPressRepeatEvent.callbacks,
            );
          }
          case "TouchStartEvent": {
            const touchStartEvent = event as TouchStartEvent;
            return buildEventHandler(
              ctx,
              touchStartEvent.name,
              "onTouchStart",
              [],
              touchStartEvent.callbacks,
            );
          }
          case "DragStartEvent": {
            const dragStartEvent = event as DragStartEvent;
            return buildDragStartEventHandler(ctx, dragStartEvent.name, dragStartEvent.callbacks);
          }
          case "DragMoveEvent": {
            const dragMoveEvent = event as DragMoveEvent;
            return buildDragMoveEventHandler(ctx, dragMoveEvent.name, dragMoveEvent.callbacks);
          }
          case "DragEndEvent": {
            const dragEndEvent = event as DragEndEvent;
            return buildDragEndEventHandler(ctx, dragEndEvent.name, dragEndEvent.callbacks);
          }
          case "DrawEvent": {
            const drawEvent = event as DrawEvent;
            return buildEventHandler(ctx, drawEvent.name, "onDraw", [], drawEvent.callbacks);
          }
          case "UpdateEvent": {
            const updateEvent = event as UpdateEvent;
            return buildEventHandler(ctx, updateEvent.name, "onUpdate", [], updateEvent.callbacks);
          }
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
  return lower2DStatements(callbacks)
    .map((callback) => generateSystem(callback, ctx))
    .join("\n");
}

function hasDragEvents(ctx: KaplayGenerationCtx): boolean {
  return ctx.loweredEntity?.hasDragEvents ?? false;
}

function getDragStateBinding(ctx: KaplayGenerationCtx): string {
  return `dragState_${toIdentifier(ctx.entity.name ?? ctx.parentBinding)}`;
}
