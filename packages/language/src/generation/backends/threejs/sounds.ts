import {
  isDetuneSoundOption,
  isLoopSoundOption,
  isPausedSoundOption,
  isSpeedSoundOption,
  isVolumeSoundOption,
  type PlaySoundOnceSystem,
  type SoundControllerSystem,
  type SoundOption,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";
import { buildScalarExpression } from "./expressions";
import { getSoundControllerBinding, type ThreeJsGenerationCtx } from "./shared";

export function buildSoundOptions(
  source: Pick<PlaySoundOnceSystem | SoundControllerSystem, "options">,
  ctx: ThreeJsGenerationCtx,
): string {
  const options: string[] = [];
  for (const option of (source.options ?? []) as SoundOption[]) {
    if (isLoopSoundOption(option)) {
      options.push("loop: true");
      continue;
    }
    if (isPausedSoundOption(option)) {
      options.push("paused: true");
      continue;
    }
    if (isVolumeSoundOption(option)) {
      options.push(`volume: ${buildScalarExpression(option.volume, ctx)}`);
      continue;
    }
    if (isSpeedSoundOption(option)) {
      options.push(`speed: ${buildScalarExpression(option.speed, ctx)}`);
      continue;
    }
    if (isDetuneSoundOption(option)) {
      options.push(`detune: ${buildScalarExpression(option.detune, ctx)}`);
    }
  }
  return `{ ${options.join(", ")} }`;
}

export function generateSoundControllerSystem(
  system: SoundControllerSystem,
  ctx: ThreeJsGenerationCtx,
): string {
  return `const ${getSoundControllerBinding(system.name)} = __createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)});`;
}

export function generatePlaySoundOnceSystem(
  system: PlaySoundOnceSystem,
  ctx: ThreeJsGenerationCtx,
): string {
  return `__createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)});`;
}
