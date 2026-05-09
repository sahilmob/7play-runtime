import { stringify } from "@/lib/helpers.js";
import { Program, Config } from "@/generated/ast.js";
import { generateSprites } from "@/generation/sprites.js";
import { generateRootEntity } from "@/generation/entities.js";

export function generate(
  program: Program,
  _filePath: string,
  _destination: string | undefined,
): string {
  const rootBinding = program.root.name;
  const rootSrc = generateRootSrc(rootBinding, program.config);
  const spritesSrc = generateSprites(program.sprites, rootBinding);
  const rootEntitySrc = generateRootEntity({
    rootBinding,
    entity: program.root,
    parentBinding: rootBinding,
  });

  return [rootSrc, spritesSrc, rootEntitySrc].join("\n");
}

const generateRootSrc = (rootBinding: string, gameOptions?: Config) => {
  const rootConfig = stringify({ ...gameOptions, global: false });

  return `
import kaplay from "kaplay";

const ${rootBinding} = kaplay(${rootConfig});
`;
};
