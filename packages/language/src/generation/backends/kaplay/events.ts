import { generateSystem } from "@/generation/backends/kaplay/systems";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DrawEvent,
  type EnterEvent,
  type ExitEvent,
  type KeyDownEvent,
  type KeyPressEvent,
  type KeyPressRepeatEvent,
  type TouchStartEvent,
  type UpdateEvent,
  type Statement,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { stringify, toIdentifier } from "@/lib/helpers";
import { lower2DStatements } from "@/two-d/lowering/statements";

export function generateEvents(ctx: KaplayGenerationCtx) {
  const dragState = hasDragEvents(ctx)
    ? `const ${getDragStateBinding(ctx)} = { active: false };`
    : "";
  const overlapStates = generateOverlapLifecycleStates(ctx);

  const handlers: string[] = [];
  for (const event of ctx.entity.events ?? []) {
    switch (event.$type) {
      case "KeyPressEvent": {
        const keyPressEvent = event as KeyPressEvent;
        handlers.push(
          buildEventHandler(
            ctx,
            keyPressEvent.name,
            "onKeyPress",
            [stringify(keyPressEvent.key)],
            keyPressEvent.callbacks,
          ),
        );
        break;
      }
      case "KeyDownEvent": {
        const keyDownEvent = event as KeyDownEvent;
        handlers.push(
          buildEventHandler(
            ctx,
            keyDownEvent.name,
            "onKeyDown",
            [stringify(keyDownEvent.key)],
            keyDownEvent.callbacks,
          ),
        );
        break;
      }
      case "KeyPressRepeatEvent": {
        const keyPressRepeatEvent = event as KeyPressRepeatEvent;
        handlers.push(
          buildEventHandler(
            ctx,
            keyPressRepeatEvent.name,
            "onKeyPressRepeat",
            [stringify(keyPressRepeatEvent.key)],
            keyPressRepeatEvent.callbacks,
          ),
        );
        break;
      }
      case "TouchStartEvent": {
        const touchStartEvent = event as TouchStartEvent;
        handlers.push(
          buildEventHandler(
            ctx,
            touchStartEvent.name,
            "onTouchStart",
            [],
            touchStartEvent.callbacks,
          ),
        );
        break;
      }
      case "DragStartEvent": {
        const dragStartEvent = event as DragStartEvent;
        handlers.push(
          buildDragStartEventHandler(ctx, dragStartEvent.name, dragStartEvent.callbacks),
        );
        break;
      }
      case "DragMoveEvent": {
        const dragMoveEvent = event as DragMoveEvent;
        handlers.push(buildDragMoveEventHandler(ctx, dragMoveEvent.name, dragMoveEvent.callbacks));
        break;
      }
      case "DragEndEvent": {
        const dragEndEvent = event as DragEndEvent;
        handlers.push(buildDragEndEventHandler(ctx, dragEndEvent.name, dragEndEvent.callbacks));
        break;
      }
      case "EnterEvent": {
        handlers.push(buildEnterEventHandler(ctx, event as EnterEvent));
        break;
      }
      case "ExitEvent": {
        handlers.push(buildExitEventHandler(ctx, event as ExitEvent));
        break;
      }
      case "DrawEvent": {
        const drawEvent = event as DrawEvent;
        handlers.push(buildEventHandler(ctx, drawEvent.name, "onDraw", [], drawEvent.callbacks));
        break;
      }
      case "UpdateEvent": {
        const updateEvent = event as UpdateEvent;
        handlers.push(
          buildEventHandler(ctx, updateEvent.name, "onUpdate", [], updateEvent.callbacks),
        );
        break;
      }
    }
  }

  return [dragState, overlapStates, handlers.join("\n")].filter(Boolean).join("\n");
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

function generateOverlapLifecycleStates(ctx: KaplayGenerationCtx): string {
  const states: string[] = [];
  for (const event of ctx.entity.events ?? []) {
    if (event.$type === "EnterEvent" || event.$type === "ExitEvent") {
      states.push(`const ${getOverlapStateBinding(ctx, event.name)} = { active: false };`);
    }
  }
  return states.join("\n");
}

function buildEnterEventHandler(ctx: KaplayGenerationCtx, event: EnterEvent): string {
  const entityBinding = ctx.entity.name ?? ctx.parentBinding;
  const targetBinding = event.target.$refText;
  const overlapStateBinding = getOverlapStateBinding(ctx, event.name);

  return `const ${event.name} = root.onUpdate(() => {
             const __isOverlapping = ${entityBinding}.isColliding(${targetBinding});
             if (__isOverlapping && !${overlapStateBinding}.active) {
${indentBlock(`${overlapStateBinding}.active = true;\n${generateCallbacks(event.callbacks, ctx)}`)}
               return;
             }
             if (!__isOverlapping) {
${indentBlock(`${overlapStateBinding}.active = false;`)}
             }
         });`;
}

function buildExitEventHandler(ctx: KaplayGenerationCtx, event: ExitEvent): string {
  const entityBinding = ctx.entity.name ?? ctx.parentBinding;
  const targetBinding = event.target.$refText;
  const overlapStateBinding = getOverlapStateBinding(ctx, event.name);

  return `const ${event.name} = root.onUpdate(() => {
             const __isOverlapping = ${entityBinding}.isColliding(${targetBinding});
             if (__isOverlapping) {
${indentBlock(`${overlapStateBinding}.active = true;\nreturn;`)}
             }
             if (!${overlapStateBinding}.active) {
${indentBlock("return;")}
             }
             ${overlapStateBinding}.active = false;
             ${generateCallbacks(event.callbacks, ctx)}
         });`;
}

function hasDragEvents(ctx: KaplayGenerationCtx): boolean {
  return ctx.loweredEntity?.interactions.hasDragEvents ?? false;
}

function getDragStateBinding(ctx: KaplayGenerationCtx): string {
  return `dragState_${toIdentifier(ctx.entity.name ?? ctx.parentBinding)}`;
}

function getOverlapStateBinding(ctx: KaplayGenerationCtx, eventName: string): string {
  return `overlapState_${toIdentifier(ctx.entity.name ?? ctx.parentBinding)}_${toIdentifier(eventName)}`;
}
