import type { ValidationAcceptor } from "langium";
import type {
  ActivatableComponent,
  BuildZoneComponent,
  CarrierComponent,
  CollectorComponent,
  DraggableComponent,
  Entity3D,
  JoystickComponent,
  SourceZoneComponent,
} from "@/generated/ast";
import { type Lowered3DEntity } from "@/three-d/lowering/types";
import { lower3DEntity } from "@/three-d/lowering/analysis";

export function validateHelperRoles(entity: Entity3D, accept: ValidationAcceptor): void {
  const lowered = lower3DEntity(entity);
  const { interactions } = lowered;

  validateResourceZoneStateShape(entity, lowered, accept);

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
    for (const component of interactions.sourceZone?.sources ?? []) {
      accept("error", "Helper-backed source zones must be named entities.", { node: component });
    }
    for (const component of interactions.buildZone?.sources ?? []) {
      accept("error", "Helper-backed build zones must be named entities.", { node: component });
    }
    for (const component of interactions.activatable?.sources ?? []) {
      accept("error", "Helper-backed activatable targets must be named entities.", {
        node: component,
      });
    }
    for (const component of interactions.revealable?.sources ?? []) {
      accept("error", "Helper-backed revealable targets must be named entities.", {
        node: component,
      });
    }
  }

  if (interactions.goalTarget && interactions.dropTarget) {
    for (const component of interactions.dropTarget.sources) {
      if (component.$type === "DroppableComponent") {
        accept(
          "error",
          "goalZone already implies droppable semantics. Use either droppable or goalZone, not both.",
          { node: component },
        );
      }
    }
  }

  if (lowered.model) {
    return;
  }

  const helperSources = [
    ...(interactions.activatable?.sources ?? []),
    ...(interactions.carrier?.sources ?? []),
    ...(interactions.collector?.sources ?? []),
    ...(interactions.dragSource?.sources ?? []),
    ...(interactions.dropTarget?.sources ?? []),
    ...(interactions.joystick?.sources ?? []),
    ...(interactions.revealable?.sources ?? []),
    ...(interactions.sourceZone?.sources ?? []),
    ...(interactions.buildZone?.sources ?? []),
  ];
  for (const component of helperSources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a model component for ${component.$type.replace("Component", "").toLowerCase()}.`,
      { node: component },
    );
  }
}

function validateResourceZoneStateShape(
  entity: Entity3D,
  lowered: Lowered3DEntity,
  accept: ValidationAcceptor,
): void {
  const { interactions } = lowered;
  if (interactions.sourceZone) {
    validateRequiredStateBinding(
      entity,
      interactions.sourceZone.component,
      "stock",
      interactions.sourceZone.stockBindingName,
      "scalar",
      accept,
    );
    if (
      interactions.sourceZone.regrowAmount !== undefined &&
      interactions.sourceZone.regrowAmount <= 0
    ) {
      accept("error", "sourceZone regrow amount must be greater than 0.", {
        node: interactions.sourceZone.component,
      });
    }
    if (
      interactions.sourceZone.regrowDelay !== undefined &&
      interactions.sourceZone.regrowDelay < 0
    ) {
      accept("error", "sourceZone regrow delay must be 0 or greater.", {
        node: interactions.sourceZone.component,
      });
    }
  }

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

  if (interactions.carrier) {
    validateRequiredStateBinding(
      entity,
      interactions.carrier.component,
      "carried",
      interactions.carrier.carriedBindingName,
      "scalar",
      accept,
    );
    validateRequiredStateBinding(
      entity,
      interactions.carrier.component,
      "capacity",
      interactions.carrier.capacityBindingName,
      "scalar",
      accept,
    );
  }

  if (interactions.collector) {
    validateRequiredStateBinding(
      entity,
      interactions.collector.component,
      "amount",
      interactions.collector.amountBindingName,
      "scalar",
      accept,
    );
  }

  if (interactions.activatable) {
    validateRequiredStateBinding(
      entity,
      interactions.activatable.component,
      "unlocked",
      interactions.activatable.unlockedBindingName,
      "boolean",
      accept,
    );
  }

  if (interactions.buildZone) {
    validateRequiredStateBinding(
      entity,
      interactions.buildZone.component,
      "progress",
      interactions.buildZone.progressBindingName,
      "scalar",
      accept,
    );
    validateRequiredStateBinding(
      entity,
      interactions.buildZone.component,
      "goal",
      interactions.buildZone.goalBindingName,
      "scalar",
      accept,
    );
    validateRequiredStateBinding(
      entity,
      interactions.buildZone.component,
      "complete",
      interactions.buildZone.completeBindingName,
      "boolean",
      accept,
    );
    if (interactions.buildZone.hoveredBindingName) {
      validateRequiredStateBinding(
        entity,
        interactions.buildZone.component,
        "hovered",
        interactions.buildZone.hoveredBindingName,
        "boolean",
        accept,
      );
    }
  }
}

function validateRequiredStateBinding(
  entity: Entity3D,
  component:
    | SourceZoneComponent
    | BuildZoneComponent
    | DraggableComponent
    | JoystickComponent
    | CarrierComponent
    | CollectorComponent
    | ActivatableComponent,
  field:
    | "stock"
    | "progress"
    | "goal"
    | "complete"
    | "hovered"
    | "dragging"
    | "moving"
    | "carried"
    | "capacity"
    | "amount"
    | "unlocked",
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
