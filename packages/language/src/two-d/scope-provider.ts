import type { AstNode, AstNodeDescription, ReferenceInfo } from "langium";
import { DefaultScopeProvider, URI } from "langium";
import {
  isCallAccess,
  isEntityCallTarget,
  isEventCallTarget,
  isGenericRefExpr,
  isPointerTarget,
  isStateTarget,
  isSoundControllerCallTarget,
  isSoundControllerSystem,
  type Access,
  type BuiltinScalar,
  type CallMethodTarget,
  type AccessTarget,
  type Entity,
  type PointerTarget,
} from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";
import { findEntity } from "@/services/find-entity";
import type { SevenPlay2DServices } from "@/two-d/services";
import { analyze2DAstNode, lower2DEntity } from "@/two-d/lowering/analysis";
import { is2DVectorAccessProperty } from "@/two-d/lowering/types";

const ROOT_ENTITY_NAME = "root";

export class SevenPlayScopeProvider extends DefaultScopeProvider {
  private readonly builtinScalarDescriptions: AstNodeDescription[] = [
    createBuiltinScalarDescription("dt"),
    createBuiltinScalarDescription("time"),
    createBuiltinScalarDescription("width"),
    createBuiltinScalarDescription("height"),
  ];

  constructor(services: SevenPlay2DServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);
    const analysis = analyze2DAstNode(context.container);
    if (!analysis) {
      return baseScope;
    }
    const { program } = analysis;

    if (context.property === "spriteRef" && context.container.$type === "SpriteComponent") {
      return this.createNamedNodeScope(program.sprites?.items ?? [], baseScope);
    }

    if (
      context.property === "target" &&
      (context.container.$type === "GenericRefExpr" ||
        context.container.$type === "SettableRefExpr")
    ) {
      const controllerScope = this.createScopeForNodes(analysis.soundControllers, baseScope);
      return this.createScope(
        [
          ...collectVisibleLocalBindingNames(context.container).map(createLocalBindingDescription),
          ...this.builtinScalarDescriptions,
          createPointerTargetDescription(),
          createRootEntityDescription(program.root),
          createStateTargetDescription(),
        ],
        controllerScope,
      );
    }

    if (context.property === "local" && context.container.$type === "LocalAssignmentTarget") {
      return this.createScope(
        collectVisibleLocalBindingNames(context.container).map(createLocalBindingDescription),
        baseScope,
      );
    }

    if (context.property === "sound") {
      return this.createNamedNodeScope(program.sounds?.items ?? [], baseScope);
    }

    if (
      context.property === "target" &&
      (context.container.$type === "EnterEvent" || context.container.$type === "ExitEvent")
    ) {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "controller") {
      return this.createNamedNodeScope(analysis.soundControllers, baseScope);
    }

    if (
      (context.property === "left" || context.property === "right") &&
      context.container.$type === "OverlapExpr"
    ) {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "entity") {
      return this.createScope([createRootEntityDescription(program.root)], baseScope);
    }

    if (context.property === "event" && isEventCallTarget(context.container)) {
      return this.createNamedNodeScope(analysis.events, baseScope);
    }

    if (context.property === "method") {
      if (isEntityCallTarget(context.container)) {
        return this.createScope(
          [createCallMethodDescription("destroy"), createCallMethodDescription("nudge")],
          baseScope,
        );
      }

      if (isEventCallTarget(context.container)) {
        return this.createScope([createCallMethodDescription("cancel")], baseScope);
      }

      if (isSoundControllerCallTarget(context.container)) {
        return this.createScope(
          [createCallMethodDescription("seek"), createCallMethodDescription("setLabel")],
          baseScope,
        );
      }
    }

    if (
      context.property === "member" &&
      (context.container.$type === "PropertyAccess" || context.container.$type === "CallAccess")
    ) {
      const owner = context.container.$container as
        | ({ target: { ref?: unknown }; access: Access[]; $type: string } & AstNode)
        | undefined;
      if (owner && (isGenericRefExpr(owner) || owner.$type === "SettableRefExpr")) {
        if (isStateTarget(owner.target.ref)) {
          return this.createScopeForNodes(findEntity(owner)?.states ?? [], baseScope);
        }
        return this.createScope(
          getAccessMemberDescriptions(owner, context.container as Access),
          baseScope,
        );
      }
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

function createCallMethodDescription(name: string): AstNodeDescription {
  const node: CallMethodTarget = {
    $type: "CallMethodTarget",
    name,
  };

  return {
    node,
    name,
    type: "CallMethodTarget",
    documentUri: URI.parse("builtin:///seven-play/calls.seven-play"),
    path: name,
  };
}

function createPointerTargetDescription(): AstNodeDescription {
  const node: PointerTarget = {
    $type: "PointerTarget",
  };

  return {
    node,
    name: "pointer",
    type: "PointerTarget",
    documentUri: URI.parse("builtin:///seven-play/pointer-target.seven-play"),
    path: "pointer",
  };
}

function createAccessTargetDescription(name: string): AstNodeDescription {
  const node: AccessTarget = {
    $type: "AccessTarget",
    name,
  };

  return {
    node,
    name,
    type: "AccessTarget",
    documentUri: URI.parse("builtin:///seven-play/access.seven-play"),
    path: name,
  };
}

function createStateTargetDescription(): AstNodeDescription {
  return {
    node: {
      $type: "StateTarget",
    },
    name: "state",
    type: "StateTarget",
    documentUri: URI.parse("builtin:///seven-play/state-target.seven-play"),
    path: "state",
  };
}

function createLocalBindingDescription(name: string): AstNodeDescription {
  return {
    node: {
      $type: "LocalBindingTarget",
      name,
    } as unknown as AstNode,
    name,
    type: "LocalBindingTarget",
    documentUri: URI.parse("builtin:///seven-play/local-binding.seven-play"),
    path: name,
  };
}

function collectVisibleLocalBindingNames(node: AstNode): string[] {
  const names = new Set<string>();
  let current: AstNode | undefined = node;

  while (current) {
    const container = current.$container as
      | (AstNode & {
          systems?: AstNode[];
          callbacks?: AstNode[];
          thenBranch?: AstNode[];
          elseBranch?: AstNode[];
          body?: AstNode[];
          name?: string;
          local?: string;
        })
      | undefined;
    const containerProperty = (current as AstNode & { $containerProperty?: string })
      .$containerProperty;

    if (
      container &&
      (containerProperty === "systems" ||
        containerProperty === "callbacks" ||
        containerProperty === "thenBranch" ||
        containerProperty === "elseBranch" ||
        containerProperty === "body")
    ) {
      const siblings = container[containerProperty] ?? [];
      for (const sibling of siblings) {
        if (sibling === current) {
          break;
        }
        const maybeNamedSibling = sibling as AstNode & { name?: string };
        if (maybeNamedSibling.$type === "LetSystem" && typeof maybeNamedSibling.name === "string") {
          names.add(maybeNamedSibling.name);
        }
      }
    }

    if (container?.$type === "RepeatSystem" && containerProperty === "body" && container.local) {
      names.add(container.local);
    }

    current = container;
  }

  return [...names];
}

function getAccessMemberDescriptions(
  owner: { target: { ref?: unknown }; access: Access[] },
  currentAccess: Access,
): AstNodeDescription[] {
  const target = owner.target.ref;
  if (!target) {
    return [];
  }

  const accessIndex = owner.access.indexOf(currentAccess);
  const prefix = accessIndex >= 0 ? owner.access.slice(0, accessIndex) : [];
  const currentIsCall = isCallAccess(currentAccess);

  if (isSoundControllerSystem(target)) {
    if (prefix.length > 0) {
      return [];
    }
    return (currentIsCall ? ["time", "duration"] : ["paused", "volume", "speed"]).map(
      createAccessTargetDescription,
    );
  }

  if (isPointerTarget(target)) {
    if (currentIsCall || prefix.length > 0) {
      return [];
    }

    return ["x", "y"].map(createAccessTargetDescription);
  }

  if (isStateTarget(target)) {
    if (currentIsCall || prefix.length > 0) {
      return [];
    }
    return [];
  }

  if ("components" in (target as object)) {
    const entity = target as Entity;
    const lowered = lower2DEntity(entity);
    if (prefix.length === 0) {
      if (currentIsCall) {
        return [];
      }
      return ["state", ...lowered.members.accessProperties].map(createAccessTargetDescription);
    }

    if (prefix.length === 1) {
      const first = getAccessMemberName(prefix[0]);
      if (first === "state" && !currentIsCall) {
        return entity.states.map((state) => createAccessTargetDescription(state.name));
      }
      if (!currentIsCall && is2DVectorAccessProperty(first)) {
        return ["x", "y"].map(createAccessTargetDescription);
      }
    }
  }

  return [];
}
