import type { ValidationAcceptor } from "langium";
import type { Entity3D, Enter3DEvent, Exit3DEvent } from "@/generated/ast";
import { lower3DEntity } from "@/three-d/lowering/analysis";
import type { ProgramAnalysis3D } from "@/three-d/lowering/types";

export function validateOverlapLifecycleEvents(
  entity: Entity3D,
  accept: ValidationAcceptor,
  loweredProgram: ProgramAnalysis3D,
): void {
  for (const event of entity.events) {
    let overlapEvent: Enter3DEvent | Exit3DEvent | undefined;
    switch (event.$type) {
      case "Enter3DEvent":
      case "Exit3DEvent":
        overlapEvent = event as Enter3DEvent | Exit3DEvent;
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

    const targetEntity = target as Entity3D;
    const targetMessage = getOverlapLifecycleEntityMessage(
      targetEntity,
      loweredProgram.entities.get(targetEntity),
    );
    if (targetMessage) {
      accept("error", targetMessage, { node: event });
    }
  }
}

function getOverlapLifecycleEntityMessage(
  entity: Entity3D,
  lowered = lower3DEntity(entity),
): string | undefined {
  if (lowered.model) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a model component for enter/exit events.`;
}
