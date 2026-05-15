import type { AstNode, AstNodeDescription, ReferenceInfo } from "langium";
import { DefaultScopeProvider, URI } from "langium";
import {
  isCallAccess,
  isEntityCallTarget,
  isGenericRefExpr,
  isEventCallTarget,
  isOverlapExpr,
  isPointerTarget,
  isPropertyAccess,
  isStateTarget,
  isSoundControllerCallTarget,
  isSoundControllerSystem,
  isSpriteComponent,
  type Access,
  type BuiltinScalar,
  type CallMethodTarget,
  type AccessTarget,
  type Event,
  type Entity,
  type PointerTarget,
} from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";
import { collectNamedEntities } from "@/services/collect-entities";
import { findEntity } from "@/services/find-entity";
import { findProgram } from "@/services/find-program";
import { collectSoundControllers } from "@/services/sound-controllers";
import type { SevenPlay2DServices } from "@/two-d/services";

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
    const program = findProgram(context.container);
    if (!program) {
      return baseScope;
    }

    if (context.property === "spriteRef" && isSpriteComponent(context.container)) {
      return this.createNamedNodeScope(program.sprites?.items ?? [], baseScope);
    }

    if (context.property === "target" && isGenericRefExpr(context.container)) {
      const controllerScope = this.createScopeForNodes(
        collectSoundControllers(program.root),
        baseScope,
      );
      return this.createScope(
        [
          ...this.builtinScalarDescriptions,
          createPointerTargetDescription(),
          createRootEntityDescription(program.root),
          createStateTargetDescription(),
        ],
        controllerScope,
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

    if (
      (context.property === "left" || context.property === "right") &&
      isOverlapExpr(context.container)
    ) {
      return this.createNamedNodeScope(collectNamedEntities(program.root), baseScope);
    }

    if (context.property === "event" && isEventCallTarget(context.container)) {
      return this.createNamedNodeScope(collectEvents(program.root), baseScope);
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
      (isPropertyAccess(context.container) || isCallAccess(context.container))
    ) {
      const owner = context.container.$container;
      if (isGenericRefExpr(owner)) {
        if (isStateTarget(owner.target.ref)) {
          return this.createScopeForNodes(findEntity(owner)?.states ?? [], baseScope);
        }
        return this.createScope(getAccessMemberDescriptions(owner, context.container), baseScope);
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

function collectEvents(root: Entity): Event[] {
  const events = root.events ?? [];
  const children = root.children?.flatMap(collectEvents) ?? [];
  return [...events, ...children];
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
    if (prefix.length === 0) {
      if (currentIsCall) {
        return [];
      }
      return getEntityAccessPropertyNames(entity).map(createAccessTargetDescription);
    }

    if (prefix.length === 1) {
      const first = getAccessMemberName(prefix[0]);
      if (!currentIsCall && (first === "pos" || first === "dir" || first === "velocity")) {
        return ["x", "y"].map(createAccessTargetDescription);
      }
    }
  }

  return [];
}

function getEntityAccessPropertyNames(entity: Entity): string[] {
  const members: string[] = [];
  if (entity.components.some((component) => component.$type === "RotateComponent")) {
    members.push("angle");
  }
  if (entity.components.some((component) => component.$type === "SpeedComponent")) {
    members.push("speed");
  }
  if (entity.components.some((component) => component.$type === "OpacityComponent")) {
    members.push("opacity");
  }
  if (entity.components.some((component) => component.$type === "RectComponent")) {
    members.push("width", "height");
  }
  if (entity.components.some((component) => component.$type === "PosComponent")) {
    members.push("pos");
  }
  if (entity.components.some((component) => component.$type === "DirComponent")) {
    members.push("dir");
  }
  if (entity.components.some((component) => component.$type === "VelocityComponent")) {
    members.push("velocity");
  }
  return members;
}
