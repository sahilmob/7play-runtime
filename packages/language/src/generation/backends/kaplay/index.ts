import type { Config, Program } from "@/generated/ast";
import { generateRootEntity } from "@/generation/backends/kaplay/entities";
import { ROOT_BINDING, getStateBinding } from "@/generation/backends/kaplay/shared";
import { generateSounds } from "@/generation/backends/kaplay/sounds";
import { generateSprites } from "@/generation/backends/kaplay/sprites";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { stringify } from "@/lib/helpers";
import { lower2DProgram } from "@/two-d/lowering/analysis";

export const kaplayBackend: GenerationBackend = {
  kind: "kaplay",
  generateProgram(program: Program, _args: GenerateArgs): string {
    const loweredProgram = lower2DProgram(program);
    const rootSrc = generateRootSrc(program.config);
    const spritesSrc = generateSprites(program.sprites);
    const soundsSrc = generateSounds(program.sounds);
    const rootEntitySrc = generateRootEntity({
      entity: program.root,
      loweredEntity: loweredProgram.entities.get(program.root),
      loweredProgram,
      parentBinding: ROOT_BINDING,
      stateBinding: getStateBinding(program.root),
    });

    return [rootSrc, spritesSrc, soundsSrc, rootEntitySrc].join("\n");
  },
};

const generateRootSrc = (config?: Config) => {
  const rootConfig = stringify({
    background: config?.background,
    global: false,
  });

  return `
import kaplay from "kaplay";

const ${ROOT_BINDING} = kaplay(${rootConfig});
`;
};
