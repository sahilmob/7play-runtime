import { Node, type Expression } from "ts-morph";

import type {
  SemanticComponent,
  SemanticEntityModel,
  SemanticEvent,
  SemanticSystem,
} from "@/semantic-model";
import { extractEventRuntimeOperations, extractSystemRuntimeOperations } from "@/runtime-ops";

import { getPropertyAccessChain, lowerExpression } from "./expressions";
import type { LoweringNames } from "./shared";
import { lowerFunctionBody } from "./statements";
import type {
  LoweredComponent,
  LoweredComponentOption,
  LoweredEntityFeatures,
  LoweredEntityModel,
  LoweredEventModel,
  LoweredSystemModel,
} from "./types";

export function buildLoweredEntityModel(
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredEntityModel {
  return {
    name: entity.entity.name,
    path: entity.entity.path,
    stateFields: [...entity.stateFields.values()].map((field) => ({
      name: field.name,
      category: field.category,
      initializer: lowerExpression(field.initializer, entity, names),
    })),
    components: [...entity.components.values()].map((component) =>
      lowerComponent(component, entity, names),
    ),
    systems: [...entity.systems.values()].map((system) => lowerSystem(system, entity, names)),
    events: [...entity.events.values()].map((event) => lowerEvent(event, entity, names)),
    children: new Map(
      [...entity.children.entries()].map(([name, child]) => [
        name,
        buildLoweredEntityModel(child, names),
      ]),
    ),
    features: collectEntityFeatures(entity),
  };
}

function lowerComponent(
  component: SemanticComponent,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredComponent {
  return {
    kind: component.kind,
    options: new Map(
      [...component.options.entries()].map(([name, option]) => [
        name,
        {
          name,
          value: lowerExpression(option.initializer, entity, names),
        } satisfies LoweredComponentOption,
      ]),
    ),
  };
}

function lowerSystem(
  system: SemanticSystem,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredSystemModel {
  return {
    name: system.name,
    body: lowerFunctionBody(system.fn, entity, names),
    operations: extractSystemRuntimeOperations(system, entity.entity.name),
  };
}

function lowerEvent(
  event: SemanticEvent,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredEventModel {
  return {
    name: event.name,
    kind: event.kind,
    targetArgs: event.targetArgs.map((arg) => lowerExpression(arg, entity, names)),
    body: lowerFunctionBody(event.callback, entity, names),
    operations: extractEventRuntimeOperations(event, entity.entity.name),
  };
}

function collectEntityFeatures(entity: SemanticEntityModel): LoweredEntityFeatures {
  const components = [...entity.components.values()];
  const events = [...entity.events.values()];
  const dragComponent = components.find((component) => component.kind === "draggable");
  const joystickComponent = components.find((component) => component.kind === "joystick");
  const dragActive = getSelfStateBindingName(dragComponent?.options.get("dragging")?.initializer);
  const joystickActive = getSelfStateBindingName(
    joystickComponent?.options.get("moving")?.initializer,
  );

  return {
    canonicalStateBindings: {
      dragActive,
      joystickActive,
    },
    transforms: {
      pos: hasComponent(components, "pos"),
      rotate: hasComponent(components, "rotate"),
      scale: hasComponent(components, "scale"),
    },
    interactions: {
      animation: hasComponent(components, "animate"),
      dragSource: hasComponent(components, "draggable"),
      dropTarget: hasComponent(components, "droppable"),
      joystick: hasComponent(components, "joystick"),
      hasPointerTargetEvents: events.some(
        (event) =>
          event.kind === "touchStart" ||
          event.kind === "dragStart" ||
          event.kind === "dragMove" ||
          event.kind === "dragEnd",
      ),
    },
    render: {
      model: hasComponent(components, "model"),
      raycastable: hasComponent(components, "raycastable"),
      tint: hasComponent(components, "tint"),
      visible: hasComponent(components, "visible"),
    },
  };
}

function getSelfStateBindingName(expression: Expression | undefined): string | undefined {
  if (!expression || !Node.isPropertyAccessExpression(expression)) {
    return undefined;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain || chain[0] !== "self" || chain[1] !== "state" || !chain[2]) {
    return undefined;
  }

  return chain[2];
}

function hasComponent(
  components: readonly SemanticComponent[],
  kind: SemanticComponent["kind"],
): boolean {
  return components.some((component) => component.kind === kind);
}
