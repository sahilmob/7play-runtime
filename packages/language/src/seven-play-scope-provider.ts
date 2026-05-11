import type { AstNode, AstNodeDescription, ReferenceInfo } from "langium";
import { DefaultScopeProvider, URI } from "langium";
import {
  isBareScalarRefExpr,
  isEventCallTarget,
  isProgram,
  isSoundControllerSystem,
  isSpriteComponent,
  type BuiltinScalar,
  type Event,
  type Entity,
  type Program,
  type SoundControllerSystem,
} from "./generated/ast";
import type { SevenPlayServices } from "./seven-play-module";

const ROOT_ENTITY_NAME = "root";

export class SevenPlayScopeProvider extends DefaultScopeProvider {
  private readonly builtinScalarDescriptions: AstNodeDescription[] = [
    createBuiltinScalarDescription("dt"),
    createBuiltinScalarDescription("width"),
    createBuiltinScalarDescription("height"),
  ];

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

    if (context.property === "target" && isBareScalarRefExpr(context.container)) {
      return this.createScope(
        [...this.builtinScalarDescriptions, createRootEntityDescription(program.root)],
        baseScope,
      );
    }

    if (context.property === "sound") {
      return this.createNamedNodeScope(program.sounds?.items ?? [], baseScope);
    }

    if (context.property === "controller") {
      return this.createNamedNodeScope(collectSoundControllers(program.root), baseScope);
    }

    if (context.property === "entity") {
      return this.createScope([createRootEntityDescription(program.root)], baseScope);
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

function createRootEntityDescription(root: Entity): AstNodeDescription {
  const documentUri = root.$document?.uri ?? URI.parse("memory:///seven-play-root");
  return {
    node: root,
    name: ROOT_ENTITY_NAME,
    type: "Entity",
    documentUri,
    path: ROOT_ENTITY_NAME,
  };
}

function createBuiltinScalarDescription(name: string): AstNodeDescription {
  const node: BuiltinScalar = {
    $type: "BuiltinScalar",
    name,
  };

  return {
    node,
    name,
    type: "BuiltinScalar",
    documentUri: URI.parse("builtin:///seven-play/std.seven-play"),
    path: name,
  };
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
