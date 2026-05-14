import { type Entity } from "@/generated/ast";
import {
  buildEntityObject,
  buildVisibleComponentUpdateBody,
  generateComponent,
} from "./components";
import { generateTouchStartEventBody, generateUpdateEventBody } from "./events";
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
    stateBinding,
    stateStringsBinding: getStateStringsBinding(entity),
  };
  const lines: string[] = [];
  lines.push(
    `const ${binding} = __createRuntimeEntity(${buildEntityObject(entity)}${parentBinding ? `, ${parentBinding}` : ""});`,
  );

  if ((entity.states?.length ?? 0) > 0) {
    lines.push(generateStateStorage(entity, binding, localCtx));
  }

  lines.push(
    ...(entity.components ?? [])
      .map((component) => generateComponent(binding, component, localCtx))
      .filter(Boolean),
  );

  const updateBodies = [
    ...generateExecutableSystems(binding, entity.systems, localCtx),
    ...(entity.components ?? [])
      .map((component) => buildVisibleComponentUpdateBody(binding, component, localCtx))
      .filter((value): value is string => Boolean(value)),
    ...(entity.events ?? [])
      .map((event) => generateUpdateEventBody(binding, event, localCtx))
      .filter((value): value is string => Boolean(value)),
  ];
  if (updateBodies.length > 0) {
    lines.push(`addComponent(world, Updatable, ${binding});`);
    state.updateHandlerRegistrations.push(
      `__updateHandlers[${binding}] = () => {\n${indentBlock(updateBodies.join("\n"))}\n};`,
    );
  }

  const touchBodies = (entity.events ?? [])
    .map((event) => generateTouchStartEventBody(binding, event, localCtx))
    .filter((value): value is string => Boolean(value));
  if (touchBodies.length > 0) {
    lines.push(`addComponent(world, Touchable, ${binding});`);
    state.touchHandlerRegistrations.push(
      `__touchHandlers[${binding}] = (__event) => {\n${indentBlock(touchBodies.join("\n"))}\n};`,
    );
  }

  lines.push(...generateDeclarationSystems(binding, entity.systems, localCtx));

  for (const child of entity.children ?? []) {
    lines.push(
      generateEntity(child, createRootCtx(child), state, getEntityBinding(child), binding),
    );
  }

  return lines.filter(Boolean).join("\n");
}
