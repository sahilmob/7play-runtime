import type { AstNode, ReferenceInfo } from "langium";
import { DefaultScopeProvider } from "langium";
import { isProgram, isSpriteComponent, type Program } from "./generated/ast.js";
import type { SevenPlayServices } from "./seven-play-module.js";

export class SevenPlayScopeProvider extends DefaultScopeProvider {
  constructor(services: SevenPlayServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);
    if (context.property !== "spriteRef" || !isSpriteComponent(context.container)) {
      return baseScope;
    }

    const program = findProgram(context.container);
    const sprites = program?.sprites?.items ?? [];
    return this.createScopeForNodes(sprites, baseScope);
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
