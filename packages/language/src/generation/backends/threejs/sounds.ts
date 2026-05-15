import type { Lowered3DSoundOptions } from "@/three-d/lowering/types";
import { buildScalarExpression } from "./expressions";
import { type ThreeJsGenerationCtx } from "./shared";

export function buildSoundOptions(
  options: Lowered3DSoundOptions,
  ctx: ThreeJsGenerationCtx,
): string {
  const serialized: string[] = [];
  if (options.loop) serialized.push("loop: true");
  if (options.paused) serialized.push("paused: true");
  if (options.volume !== undefined) {
    serialized.push(`volume: ${buildScalarExpression(options.volume, ctx)}`);
  }
  if (options.speed !== undefined) {
    serialized.push(`speed: ${buildScalarExpression(options.speed, ctx)}`);
  }
  if (options.detune !== undefined) {
    serialized.push(`detune: ${buildScalarExpression(options.detune, ctx)}`);
  }
  return `{ ${serialized.join(", ")} }`;
}
