import type { AstNode, ReferenceInfo } from "langium";
import { DefaultScopeProvider } from "langium";
import {
  isEventCallTarget,
  isProgram,
  isSoundControllerSystem,
  isSpriteComponent,
  type Event,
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

    if (context.property === "controller") {
      return this.createNamedNodeScope(collectSoundControllers(program.root), baseScope);
    }

    if (context.property === "event" && isEventCallTarget(context.container)) {
      return this.createNamedNodeScope(collectEvents(program.root), baseScope);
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

function collectEvents(root: Entity): Event[] {
  const events = root.events ?? [];
  const children = root.children?.flatMap(collectEvents) ?? [];
  return [...events, ...children];
}
