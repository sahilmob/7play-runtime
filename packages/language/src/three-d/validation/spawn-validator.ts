import type { ValidationAcceptor } from "langium";
import {
  isNumberLiteralExpr,
  isSpawnGrid3D,
  isVec3LiteralExpr,
  type Entity3D,
  type ScalarExpr,
} from "@/generated/ast";

export function validateSpawns(entity: Entity3D, accept: ValidationAcceptor): void {
  for (const spawn of entity.spawns ?? []) {
    if (!isSpawnGrid3D(spawn) || !isVec3LiteralExpr(spawn.step)) {
      continue;
    }
    if (Math.max(1, Math.floor(spawn.cols)) <= 1 && Math.max(1, Math.floor(spawn.rows)) <= 1) {
      continue;
    }

    const stepX = readLiteralNumber(spawn.step.x);
    const stepZ = readLiteralNumber(spawn.step.z);
    if (stepX === 0 && stepZ === 0) {
      accept("error", "grid spawn needs a non-zero horizontal step. Use step.x, step.z, or both.", {
        node: spawn.step,
      });
    }
  }
}

function readLiteralNumber(expr: ScalarExpr): number | undefined {
  return isNumberLiteralExpr(expr) ? expr.value : undefined;
}
