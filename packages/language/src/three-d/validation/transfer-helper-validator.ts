import type { ValidationAcceptor } from "langium";
import type { Entity3D, Statement } from "@/generated/ast";
import { lower3DEntity } from "@/three-d/lowering/analysis";

export function validateTransferHelpers(
  entity: Entity3D,
  systems: readonly Statement[],
  accept: ValidationAcceptor,
): void {
  const lowered = lower3DEntity(entity);

  for (const system of systems) {
    switch (system.$type) {
      case "CollectIntoSystem":
        if (!lowered.interactions.sourceZone) {
          accept("error", "collectFor can only be used on entities with sourceZone.", {
            node: system,
          });
        }
        validateScalarStateBinding(entity, system, "carried", accept);
        validateScalarStateBinding(entity, system, "capacity", accept);
        break;
      case "DepositIntoSystem":
        if (!lowered.interactions.buildZone) {
          accept("error", "receiveFrom can only be used on entities with buildZone.", {
            node: system,
          });
        }
        validateScalarStateBinding(entity, system, "carried", accept);
        break;
      case "CompleteBuildSystem":
        if (!lowered.interactions.buildZone) {
          accept("error", "completeBuild can only be used on entities with buildZone.", {
            node: system,
          });
        }
        break;
      case "IfSystem":
        validateTransferHelpers(
          entity,
          (system as Statement & { thenBranch: Statement[] }).thenBranch,
          accept,
        );
        validateTransferHelpers(
          entity,
          (system as Statement & { elseBranch: Statement[] }).elseBranch,
          accept,
        );
        break;
    }
  }
}

function validateScalarStateBinding(
  entity: Entity3D,
  system: {
    carried?: { ref?: { $type: string }; $refText?: string };
    capacity?: { ref?: { $type: string }; $refText?: string };
    $type: string;
  },
  property: "carried" | "capacity",
  accept: ValidationAcceptor,
): void {
  const reference = system[property];
  const binding = reference?.ref;
  if (!binding) {
    return;
  }

  if (binding.$type === "ScalarStateBinding") {
    return;
  }

  accept(
    "error",
    `Entity '${entity.name ?? "root"}' uses ${system.$type.replace("System", "")} but its ${property} binding must reference a scalar state.`,
    { node: system as never, property },
  );
}
