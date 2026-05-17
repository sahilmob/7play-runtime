import type { ValidationAcceptor } from "langium";
import type { DraggableComponent, Entity3D, JoystickComponent } from "@/generated/ast";
import { lower3DEntity } from "@/three-d/lowering/analysis";

export function validateHelperRoles(entity: Entity3D, accept: ValidationAcceptor): void {
  const lowered = lower3DEntity(entity);
  const { interactions } = lowered;

  if (interactions.dragSource?.draggingBindingName) {
    validateRequiredStateBinding(
      entity,
      interactions.dragSource.component,
      "dragging",
      interactions.dragSource.draggingBindingName,
      "boolean",
      accept,
    );
  }

  if (interactions.joystick?.movingBindingName) {
    validateRequiredStateBinding(
      entity,
      interactions.joystick.component,
      "moving",
      interactions.joystick.movingBindingName,
      "boolean",
      accept,
    );
  }

  if (!entity.name) {
    for (const component of interactions.dragSource?.sources ?? []) {
      accept("error", "Helper-backed drag targets must be named entities.", { node: component });
    }
    for (const component of interactions.joystick?.sources ?? []) {
      accept("error", "Helper-backed joystick targets must be named entities.", {
        node: component,
      });
    }
    for (const component of interactions.dropTarget?.sources ?? []) {
      accept("error", "Helper-backed drop targets must be named entities.", { node: component });
    }
  }

  if (lowered.model) {
    return;
  }

  const helperSources = [
    ...(interactions.animation?.sources ?? []),
    ...(interactions.dragSource?.sources ?? []),
    ...(interactions.dropTarget?.sources ?? []),
    ...(interactions.joystick?.sources ?? []),
  ];
  for (const component of helperSources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a model component for ${component.$type.replace("Component", "").toLowerCase()}.`,
      { node: component },
    );
  }
}

function validateRequiredStateBinding(
  entity: Entity3D,
  component: DraggableComponent | JoystickComponent,
  field: "dragging" | "moving",
  bindingName: string | undefined,
  expectedKind: "scalar" | "boolean",
  accept: ValidationAcceptor,
): void {
  const binding = entity.states.find((state) => state.name === bindingName);
  if (!binding) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' uses ${component.$type.replace("Component", "")} but its ${field} binding could not be resolved.`,
      { node: component, property: field },
    );
    return;
  }

  const actualKind =
    binding.$type === "ScalarStateBinding"
      ? "scalar"
      : binding.$type === "BooleanStateBinding"
        ? "boolean"
        : "string";
  if (actualKind !== expectedKind) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' uses ${component.$type.replace("Component", "")} but its ${field} binding must reference a ${expectedKind} state.`,
      { node: component, property: field },
    );
  }
}
