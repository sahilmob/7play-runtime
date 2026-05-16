import type { ValidationAcceptor } from "langium";
import { isVisibleComponent, type Entity3D, type Statement } from "@/generated/ast";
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
        validateCarrierTarget(
          system as Statement & { worker?: { ref?: Entity3D; $refText?: string } },
          accept,
        );
        break;
      case "DepositIntoSystem":
        if (!lowered.interactions.buildZone) {
          accept("error", "receiveFrom can only be used on entities with buildZone.", {
            node: system,
          });
        }
        validateCarrierTarget(
          system as Statement & { worker?: { ref?: Entity3D; $refText?: string } },
          accept,
        );
        break;
      case "CompleteBuildSystem":
        if (!lowered.interactions.buildZone) {
          accept("error", "completeBuild can only be used on entities with buildZone.", {
            node: system,
          });
        }
        break;
      case "RevealOnCompleteSystem": {
        if (!lowered.interactions.buildZone) {
          accept("error", "revealOnComplete can only be used on entities with buildZone.", {
            node: system,
          });
        }
        const target = (system as Statement & { target?: { ref?: Entity3D; $refText?: string } })
          .target?.ref;
        if (target && !lower3DEntity(target).interactions.revealable) {
          accept(
            "error",
            `revealOnComplete target '${(system as Statement & { target?: { $refText?: string } }).target?.$refText ?? "unknown"}' must use revealable.`,
            { node: system, property: "target" },
          );
        }
        if (target && target.components.some(isVisibleComponent)) {
          accept(
            "error",
            `revealOnComplete target '${target.name ?? "root"}' must not declare its own visible component.`,
            { node: system },
          );
        }
        break;
      }
      case "UnlockOnCompleteSystem":
        if (!lowered.interactions.buildZone) {
          accept("error", "unlockOnComplete can only be used on entities with buildZone.", {
            node: system,
          });
        }
        validateActivatableTarget(
          system as Statement & { target?: { ref?: Entity3D; $refText?: string } },
          accept,
        );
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

function validateCarrierTarget(
  system: { worker?: { ref?: Entity3D; $refText?: string } },
  accept: ValidationAcceptor,
): void {
  const worker = system.worker?.ref;
  if (!worker) {
    return;
  }

  if (lower3DEntity(worker).interactions.carrier) {
    return;
  }

  accept(
    "error",
    `transfer helper target '${system.worker?.$refText ?? "unknown"}' must use carrier.`,
    { node: system as never, property: "worker" },
  );
}

function validateActivatableTarget(
  system: {
    target?: { ref?: Entity3D; $refText?: string };
  },
  accept: ValidationAcceptor,
): void {
  const target = system.target?.ref;
  if (!target) {
    return;
  }

  if (lower3DEntity(target).interactions.activatable) {
    return;
  }

  accept(
    "error",
    `unlockOnComplete target '${system.target?.$refText ?? "unknown"}' must use activatable.`,
    { node: system as never, property: "target" },
  );
}
