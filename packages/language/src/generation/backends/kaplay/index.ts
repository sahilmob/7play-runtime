import type { Config, Program } from "@/generated/ast";
import { generateRootEntity } from "@/generation/backends/kaplay/entities";
import { generateSounds } from "@/generation/backends/kaplay/sounds";
import { generateSprites } from "@/generation/backends/kaplay/sprites";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { stringify } from "@/lib/helpers";

const ROOT_ENTITY_NAME = "root";

export const kaplayBackend: GenerationBackend = {
  kind: "kaplay",
  generateProgram(program: Program, _args: GenerateArgs): string {
    const rootBinding = ROOT_ENTITY_NAME;
    const rootSrc = generateRootSrc(rootBinding, program.config);
    const spritesSrc = generateSprites(program.sprites, rootBinding);
    const soundsSrc = generateSounds(program.sounds, rootBinding);
    const rootEntitySrc = generateRootEntity({
      rootBinding,
      entity: program.root,
      parentBinding: rootBinding,
    });

    return [rootSrc, spritesSrc, soundsSrc, rootEntitySrc].join("\n");
  },
};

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
