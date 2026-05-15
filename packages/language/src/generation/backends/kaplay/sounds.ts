import {
  type DetuneSoundOption,
  type SpeedSoundOption,
  type PlaySoundOnceSystem,
  type SoundControllerSystem,
  type Sounds,
  type VolumeSoundOption,
} from "@/generated/ast";
import {
  buildScalarExpression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { ROOT_BINDING, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { stringify } from "@/lib/helpers";

export const generateSounds = (sounds: Sounds | undefined): string => {
  return (sounds?.items ?? [])
    .map((sound) => {
      return `${ROOT_BINDING}.loadSound(${stringify(sound.name)}, ${stringify(sound.src)});`;
    })
    .join("\n");
};

export const buildSoundOptions = (
  source: Pick<PlaySoundOnceSystem, "options"> | Pick<SoundControllerSystem, "options">,
  ctx: KaplayGenerationCtx,
): string => {
  return withGenerationBindings(ctx.localBindings, ctx.stateBinding, () => {
    const options: string[] = [];
    let loop = false;
    let detune: string | undefined;
    let paused = false;
    let volume: string | undefined;
    let speed: string | undefined;

    for (const option of source.options ?? []) {
      switch (option.$type) {
        case "LoopSoundOption":
          loop = true;
          break;
        case "DetuneSoundOption":
          detune = buildScalarExpression((option as DetuneSoundOption).detune);
          break;
        case "PausedSoundOption":
          paused = true;
          break;
        case "VolumeSoundOption":
          volume = buildScalarExpression((option as VolumeSoundOption).volume);
          break;
        case "SpeedSoundOption":
          speed = buildScalarExpression((option as SpeedSoundOption).speed);
          break;
      }
    }

    if (loop) options.push("loop: true");
    if (detune !== undefined) options.push(`detune: ${detune}`);
    if (paused) options.push("paused: true");
    if (volume !== undefined) options.push(`volume: ${volume}`);
    if (speed !== undefined) options.push(`speed: ${speed}`);

    return options.length > 0 ? `{ ${options.join(", ")} }` : "";
  });
};
