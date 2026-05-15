import { type Entity } from "@/generated/ast";
import {
  buildEntityObject,
  buildVisibleComponentUpdateBody,
  generateComponent,
} from "./components";
import {
  generateDragEndEventBody,
  generateDragMoveEventBody,
  generateDragStartEventBody,
  generateOverlapLifecycleEventDeclaration,
  generateTouchStartEventBody,
  generateUpdateEventBody,
} from "./events";
import {
  createRootCtx,
  getEntityBinding,
  getStateBinding,
  getStateStringsBinding,
  type ThreeJsGenerationCtx,
  type ThreeJsGenerationState,
} from "./shared";
import { generateDeclarationSystems, generateExecutableSystems } from "./systems";
import { indentBlock } from "@/generation/utils";
import { generateStateStorage } from "./state";

export function generateEntity(
  entity: Entity,
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
  binding: string,
  parentBinding?: string,
): string {
  const stateBinding = getStateBinding(entity);
  const localCtx: ThreeJsGenerationCtx = {
    entity,
    entityBinding: binding,
    localBindings: new Map(ctx.localBindings),
    loweredEntity: ctx.loweredProgram?.entities.get(entity),
    loweredProgram: ctx.loweredProgram,
    stateBinding,
    stateStringsBinding: getStateStringsBinding(entity),
  };
  const lines: string[] = [];
  lines.push(
    `const ${binding} = __createRuntimeEntity(${buildEntityObject(entity, localCtx)}${parentBinding ? `, ${parentBinding}` : ""});`,
  );

  if ((entity.states?.length ?? 0) > 0) {
    lines.push(generateStateStorage(entity, binding, localCtx));
  }

  for (const component of entity.components ?? []) {
    const generated = generateComponent(binding, component, localCtx);
    if (generated) {
      lines.push(generated);
    }
  }

  for (const event of entity.events ?? []) {
    const declaration = generateOverlapLifecycleEventDeclaration(binding, event);
    if (declaration) {
      lines.push(declaration);
    }
  }

  const updateBodies = [...generateExecutableSystems(binding, entity.systems, localCtx)];
  for (const component of entity.components ?? []) {
    const generated = buildVisibleComponentUpdateBody(binding, component, localCtx);
    if (generated) {
      updateBodies.push(generated);
    }
  }
  for (const event of entity.events ?? []) {
    const generated = generateUpdateEventBody(binding, event, localCtx);
    if (generated) {
      updateBodies.push(generated);
    }
  }
  if (updateBodies.length > 0) {
    lines.push(`addComponent(world, Updatable, ${binding});`);
    state.updateHandlerRegistrations.push(
      `__updateHandlers[${binding}] = () => {\n${indentBlock(updateBodies.join("\n"))}\n};`,
    );
  }

  const touchBodies: string[] = [];
  const dragStartBodies: string[] = [];
  const dragMoveBodies: string[] = [];
  const dragEndBodies: string[] = [];
  for (const event of entity.events ?? []) {
    const touchBody = generateTouchStartEventBody(binding, event, localCtx);
    if (touchBody) {
      touchBodies.push(touchBody);
    }
    const dragStartBody = generateDragStartEventBody(binding, event, localCtx);
    if (dragStartBody) {
      dragStartBodies.push(dragStartBody);
    }
    const dragMoveBody = generateDragMoveEventBody(binding, event, localCtx);
    if (dragMoveBody) {
      dragMoveBodies.push(dragMoveBody);
    }
    const dragEndBody = generateDragEndEventBody(binding, event, localCtx);
    if (dragEndBody) {
      dragEndBodies.push(dragEndBody);
    }
  }
  if (touchBodies.length > 0) {
    lines.push(`addComponent(world, Touchable, ${binding});`);
    state.touchHandlerRegistrations.push(
      `__touchHandlers[${binding}] = (__event) => {\n${indentBlock(touchBodies.join("\n"))}\n};`,
    );
  }
  if (dragStartBodies.length > 0 || dragMoveBodies.length > 0 || dragEndBodies.length > 0) {
    lines.push(`addComponent(world, Draggable, ${binding});`);
  }
  if (dragStartBodies.length > 0) {
    state.dragStartHandlerRegistrations.push(
      `__dragStartHandlers[${binding}] = (__event) => {\n${indentBlock(dragStartBodies.join("\n"))}\n};`,
    );
  }
  if (dragMoveBodies.length > 0) {
    state.dragMoveHandlerRegistrations.push(
      `__dragMoveHandlers[${binding}] = (__event) => {\n${indentBlock(dragMoveBodies.join("\n"))}\n};`,
    );
  }
  if (dragEndBodies.length > 0) {
    state.dragEndHandlerRegistrations.push(
      `__dragEndHandlers[${binding}] = (__event) => {\n${indentBlock(dragEndBodies.join("\n"))}\n};`,
    );
  }

  lines.push(...generateDeclarationSystems(binding, entity.systems, localCtx));

  for (const child of entity.children ?? []) {
    lines.push(
      generateEntity(
        child,
        createRootCtx(child, ctx.loweredProgram),
        state,
        getEntityBinding(child),
        binding,
      ),
    );
  }

  return lines.filter(Boolean).join("\n");
}
