import type { Program3D } from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { stringify, toIdentifier } from "@/lib/helpers";

export function generateModelManifest(program: Program3D): string {
  const entries = (program.models?.items ?? []).map(
    (model) => `${toIdentifier(model.name)}: ${stringify(model.src)}`,
  );
  return `const __modelUrls = {\n${indentBlock(entries.join(",\n"))}\n};`;
}

export function generateSoundManifest(program: Program3D): string {
  const entries = (program.sounds?.items ?? []).map(
    (sound) => `${toIdentifier(sound.name)}: ${stringify(sound.src)}`,
  );
  return `const __soundUrls = {\n${indentBlock(entries.join(",\n"))}\n};`;
}

export function generateAssetLoading(program: Program3D): string {
  const lines: string[] = [];

  if ((program.models?.items.length ?? 0) > 0) {
    lines.push(`await __loadModelAssets(__modelUrls);`);
  }

  if ((program.sounds?.items.length ?? 0) > 0) {
    lines.push(`await __loadSoundAssets(__soundUrls);`);
  }

  return lines.join("\n");
}
