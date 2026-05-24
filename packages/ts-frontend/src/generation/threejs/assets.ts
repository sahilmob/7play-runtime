import type { LoweredProgramModel } from "@/lowered-model";
import type { GeneratorSpatialProfile } from "./shared";

export function buildModelManifest(program: LoweredProgramModel): string {
  if (program.models.size === 0) {
    return "";
  }

  const entries = [...program.models.entries()]
    .map(([, value]) => {
      const initializer = value.property.getInitializer();
      const src = initializer ? initializer.getText() : `""`;
      return `  ${value.name}: ${src},`;
    })
    .join("\n");

  return `const __modelUrls = {\n${entries}\n};`;
}

export function buildSoundManifest(program: LoweredProgramModel): string {
  if (program.sounds.size === 0) {
    return "";
  }

  const entries = [...program.sounds.entries()]
    .map(([, value]) => {
      const initializer = value.property.getInitializer();
      const src = initializer ? initializer.getText() : `""`;
      return `  ${value.name}: ${src},`;
    })
    .join("\n");

  return `const __soundUrls = {\n${entries}\n};`;
}

export function buildSpriteManifest(program: LoweredProgramModel): string {
  if (program.sprites.size === 0) {
    return "";
  }

  const entries = [...program.sprites.entries()]
    .map(([, value]) => {
      const initializer = value.property.getInitializer();
      const src = initializer ? initializer.getText() : `""`;
      return `  ${value.name}: ${src},`;
    })
    .join("\n");

  return `const __spriteUrls = {\n${entries}\n};`;
}

export function generateLayoutHelpers(_profile: GeneratorSpatialProfile): string {
  return [
    `const range = (count) => {`,
    `  const __count = Math.max(0, Math.floor(count));`,
    `  const __items = [];`,
    `  for (let __index = 0; __index < __count; __index += 1) {`,
    `    __items.push(__index);`,
    `  }`,
    `  return __items;`,
    `};`,
    `const ringPositions = (center, radius, count, startAngle = 0) => {`,
    `  const __count = Math.max(0, Math.floor(count));`,
    `  const __items = [];`,
    `  for (let __index = 0; __index < __count; __index += 1) {`,
    `    const __angle = ((startAngle + (__index / __count) * 360) * Math.PI) / 180;`,
    `    __items.push(new Vector3(center.x + Math.cos(__angle) * radius, center.y + Math.sin(__angle) * radius, center.z));`,
    `  }`,
    `  return __items;`,
    `};`,
    `const gridPositions = ({ origin, cols, rows, step }) => {`,
    `  const __cols = Math.max(1, Math.floor(cols));`,
    `  const __rows = Math.max(1, Math.floor(rows));`,
    `  const __items = [];`,
    `  for (let __row = 0; __row < __rows; __row += 1) {`,
    `    for (let __col = 0; __col < __cols; __col += 1) {`,
    `      __items.push(new Vector3(origin.x + __col * step.x, origin.y + __row * step.y, origin.z));`,
    `    }`,
    `  }`,
    `  return __items;`,
    `};`,
  ].join("\n");
}
