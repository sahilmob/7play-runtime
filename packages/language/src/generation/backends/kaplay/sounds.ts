import { type Sounds } from "@/generated/ast";
import {
  buildScalarExpression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { ROOT_BINDING, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { stringify } from "@/lib/helpers";
import type { Lowered2DSoundOptions } from "@/two-d/lowering/types";

export const generateSounds = (sounds: Sounds | undefined): string => {
  return (sounds?.items ?? [])
    .map((sound) => {
      return `${ROOT_BINDING}.loadSound(${stringify(sound.name)}, ${stringify(sound.src)});`;
    })
    .join("\n");
};

export const buildSoundOptions = (
  options: Lowered2DSoundOptions,
  ctx: KaplayGenerationCtx,
): string => {
  return withGenerationBindings(ctx.localBindings, ctx.stateBinding, () => {
    const serialized: string[] = [];
    if (options.loop) serialized.push("loop: true");
    if (options.detune !== undefined) {
      serialized.push(`detune: ${buildScalarExpression(options.detune)}`);
    }
    if (options.paused) serialized.push("paused: true");
    if (options.volume !== undefined) {
      serialized.push(`volume: ${buildScalarExpression(options.volume)}`);
    }
    if (options.speed !== undefined) {
      serialized.push(`speed: ${buildScalarExpression(options.speed)}`);
    }

    return serialized.length > 0 ? `{ ${serialized.join(", ")} }` : "";
  });
};
