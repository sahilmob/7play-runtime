import type { ValidationAcceptor } from "langium";
import { type EnterEvent, type Entity, type ExitEvent } from "@/generated/ast";
import { lower2DEntity } from "@/two-d/lowering/analysis";
import type { ProgramAnalysis2D } from "@/two-d/lowering/types";

export function validateOverlapLifecycleEvents(
  entity: Entity,
  accept: ValidationAcceptor,
  loweredProgram: ProgramAnalysis2D,
): void {
  for (const event of entity.events) {
    let overlapEvent: EnterEvent | ExitEvent | undefined;
    switch (event.$type) {
      case "EnterEvent":
      case "ExitEvent":
        overlapEvent = event as EnterEvent | ExitEvent;
        break;
      default:
        continue;
    }

    const selfMessage = getOverlapLifecycleEntityMessage(
      entity,
      loweredProgram.entities.get(entity),
    );
    if (selfMessage) {
      accept("error", selfMessage, { node: event });
    }

    const target = overlapEvent.target.ref;
    if (!target) {
      continue;
    }

    const targetMessage = getOverlapLifecycleEntityMessage(
      target,
      loweredProgram.entities.get(target),
    );
    if (targetMessage) {
      accept("error", targetMessage, { node: event });
    }
  }
}

function getOverlapLifecycleEntityMessage(
  entity: Entity,
  lowered = lower2DEntity(entity),
): string | undefined {
  if (!lowered.components.area) {
    return `Entity '${entity.name ?? "root"}' requires an area component for enter/exit events.`;
  }

  if (lowered.components.hasShape) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for enter/exit events.`;
}
