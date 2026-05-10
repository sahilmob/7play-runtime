import {
  isDetuneSoundOption,
  isLoopSoundOption,
  isPausedSoundOption,
  isSpeedSoundOption,
  isVolumeSoundOption,
  type PlaySoundOnceSystem,
  type SoundControllerSystem,
  type Sounds,
} from "@/generated/ast";
import {
  buildScalarExpression,
  withLocalBindings,
  withRootBinding,
} from "@/generation/backends/kaplay/expressions";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { stringify } from "@/lib/helpers";

export const generateSounds = (sounds: Sounds | undefined, rootBinding: string): string => {
  return (sounds?.items ?? [])
    .map((sound) => {
      return `${rootBinding}.loadSound(${stringify(sound.name)}, ${stringify(sound.src)});`;
    })
    .join("\n");
};

export const buildSoundOptions = (
  source: Pick<PlaySoundOnceSystem, "options"> | Pick<SoundControllerSystem, "options">,
  ctx: KaplayGenerationCtx,
): string => {
  return withRootBinding(ctx.rootBinding, () =>
    withLocalBindings(ctx.localBindings, () => {
      const options: string[] = [];
      const sourceOptions = source.options ?? [];
      const loop = sourceOptions.find(isLoopSoundOption);
      const detune = sourceOptions.find(isDetuneSoundOption);
      const paused = sourceOptions.find(isPausedSoundOption);
      const volume = sourceOptions.find(isVolumeSoundOption);
      const speed = sourceOptions.find(isSpeedSoundOption);

      if (loop) {
        options.push("loop: true");
      }
      if (detune !== undefined) {
        options.push(`detune: ${buildScalarExpression(detune.detune)}`);
      }
      if (paused) {
        options.push("paused: true");
      }
      if (volume !== undefined) {
        options.push(`volume: ${buildScalarExpression(volume.volume)}`);
      }
      if (speed !== undefined) {
        options.push(`speed: ${buildScalarExpression(speed.speed)}`);
      }

      return options.length > 0 ? `{ ${options.join(", ")} }` : "";
    }),
  );
};
