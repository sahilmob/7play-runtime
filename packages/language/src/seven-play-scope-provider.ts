import type { AstNode, ReferenceInfo } from "langium";
import { DefaultScopeProvider } from "langium";
import {
  isCallSystem,
  isPauseSoundSystem,
  isProgram,
  isResumeSoundSystem,
  isSoundControllerSystem,
  isSpriteComponent,
  isToggleSoundSystem,
  type Entity,
  type Program,
  type SoundControllerSystem,
} from "./generated/ast";
import type { SevenPlayServices } from "./seven-play-module";

export class SevenPlayScopeProvider extends DefaultScopeProvider {
  constructor(services: SevenPlayServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);
    const program = findProgram(context.container);
    if (!program) {
      return baseScope;
    }

    if (context.property === "spriteRef" && isSpriteComponent(context.container)) {
      return this.createNamedNodeScope(program.sprites?.items ?? [], baseScope);
    }

    if (context.property === "sound") {
      return this.createNamedNodeScope(program.sounds?.items ?? [], baseScope);
    }

    if (
      context.property === "controller" &&
      (isPauseSoundSystem(context.container) ||
        isResumeSoundSystem(context.container) ||
        isToggleSoundSystem(context.container) ||
        isCallSystem(context.container))
    ) {
      return this.createNamedNodeScope(collectSoundControllers(program.root), baseScope);
    }

    return baseScope;
  }

  private createNamedNodeScope(
    nodes: Array<{ name: string } & AstNode>,
    baseScope: ReturnType<DefaultScopeProvider["getScope"]>,
  ) {
    return this.createScopeForNodes(nodes, baseScope);
  }
}

function findProgram(node: AstNode): Program | undefined {
  let current: AstNode | undefined = node;
  while (current) {
    if (isProgram(current)) {
      return current;
    }
    current = current.$container;
  }
  return undefined;
}

function collectSoundControllers(root: Entity): SoundControllerSystem[] {
  const systems = root.systems?.filter(isSoundControllerSystem) ?? [];
  const children = root.children?.flatMap(collectSoundControllers) ?? [];
  return [...systems, ...children];
}
