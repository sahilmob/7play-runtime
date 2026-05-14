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
  SOUND_ASSET_BINDING,
  type PlayCanvasGenerationCtx,
} from "@/generation/backends/playcanvas/shared";
import { buildScalarExpression } from "@/generation/backends/playcanvas/expressions";
import { stringify } from "@/lib/helpers";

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
  source: Pick<PlaySoundOnceSystem, "options"> | Pick<SoundControllerSystem, "options">,
  ctx: PlayCanvasGenerationCtx,
): string {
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
    options.push(`detune: ${buildScalarExpression(detune.detune, ctx)}`);
  }
  if (paused) {
    options.push("paused: true");
  }
  if (volume !== undefined) {
    options.push(`volume: ${buildScalarExpression(volume.volume, ctx)}`);
  }
  if (speed !== undefined) {
    options.push(`speed: ${buildScalarExpression(speed.speed, ctx)}`);
  }

  return options.length > 0 ? `{ ${options.join(", ")} }` : "{}";
}
