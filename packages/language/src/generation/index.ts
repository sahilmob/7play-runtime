import { stringify } from "@/lib/helpers";
import { Program, Config } from "@/generated/ast";
import { generateSprites } from "@/generation/sprites";
import { generateRootEntity } from "@/generation/entities";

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

const generateRootSrc = (rootBinding: string, config?: Config) => {
  const rootConfig = stringify({
    background: config?.background,
    global: false,
  });

  return `
import kaplay from "kaplay";

const ${rootBinding} = kaplay(${rootConfig});
`;
};
