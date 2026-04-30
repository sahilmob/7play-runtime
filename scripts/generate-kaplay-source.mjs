import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const projectRoot = path.resolve(import.meta.dirname, "..");
const inputPath = path.join(projectRoot, "node_modules/kaplay/dist/kaplay.mjs");
const outputPath = path.join(
  projectRoot,
  "src/generated/kaplay-source.ts",
);

const kaplaySource = readFileSync(inputPath, "utf8");

const output = `export const kaplayModuleSource: string = ${JSON.stringify(kaplaySource)};\n`;

writeFileSync(outputPath, output, "utf8");
