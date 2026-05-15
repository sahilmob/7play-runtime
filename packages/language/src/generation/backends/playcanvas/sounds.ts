import { type Sounds } from "@/generated/ast";
import {
  SOUND_ASSET_BINDING,
  type PlayCanvasGenerationCtx,
} from "@/generation/backends/playcanvas/shared";
import { buildScalarExpression } from "@/generation/backends/playcanvas/expressions";
import { stringify } from "@/lib/helpers";
import type { Lowered3DSoundOptions } from "@/three-d/lowering/types";

export function generateSounds(sounds: Sounds | undefined): string {
  const lines: string[] = [];
  for (const sound of sounds?.items ?? []) {
    lines.push(
      `${SOUND_ASSET_BINDING}[${stringify(sound.name)}] = await __loadSoundAsset(app, ${stringify(sound.name)}, ${stringify(sound.src)});`,
    );
  }
  return lines.join("\n");
}

export function buildSoundOptions(
  options: Lowered3DSoundOptions,
  ctx: PlayCanvasGenerationCtx,
): string {
  const serialized: string[] = [];
  if (options.loop) serialized.push("loop: true");
  if (options.detune !== undefined) {
    serialized.push(`detune: ${buildScalarExpression(options.detune, ctx)}`);
  }
  if (options.paused) serialized.push("paused: true");
  if (options.volume !== undefined) {
    serialized.push(`volume: ${buildScalarExpression(options.volume, ctx)}`);
  }
  if (options.speed !== undefined) {
    serialized.push(`speed: ${buildScalarExpression(options.speed, ctx)}`);
  }

  return serialized.length > 0 ? `{ ${serialized.join(", ")} }` : "{}";
}
