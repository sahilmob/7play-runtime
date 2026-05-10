import { generate, type Program } from "@7play/language";
import * as fs from "node:fs";
import * as path from "node:path";
import { extractDestinationAndName } from "./util.js";

export function generateJavaScript(
  program: Program,
  filePath: string,
  destination: string | undefined,
): string {
  const data = extractDestinationAndName(filePath, destination);
  const generatedFilePath = `${path.join(data.destination, data.name)}.js`;
  const output = generate(program, "", "");

  if (!fs.existsSync(data.destination)) {
    fs.mkdirSync(data.destination, { recursive: true });
  }
  fs.writeFileSync(generatedFilePath, output);
  return generatedFilePath;
}
