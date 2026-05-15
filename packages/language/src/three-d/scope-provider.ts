import type { AstNodeDescription, ReferenceInfo } from "langium";
import { DefaultScopeProvider, URI } from "langium";
import {
  isBuiltinScalar,
  isCallAccess,
  isEntityCallTarget,
  isEntity,
  isGenericRefExpr,
  isModelComponent,
  isOverlapExpr,
  isProgram3D,
  isPointerTarget,
  isPropertyAccess,
  isStateTarget,
  isSoundControllerSystem,
  isVec3RefExpr,
  type Access,
  type AccessTarget,
  type BuiltinScalar,
  type CallMethodTarget,
  type Entity,
  type PointerTarget,
} from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";
import { collectNamedEntities } from "@/services/collect-entities";
import { findEntity } from "@/services/find-entity";
import { findProgram } from "@/services/find-program";
import { collectSoundControllers } from "@/services/sound-controllers";
import type { SevenPlay3DServices } from "@/three-d/services";

const ROOT_ENTITY_NAME = "root";

export class SevenPlay3DScopeProvider extends DefaultScopeProvider {
  constructor(services: SevenPlay3DServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);
    const program = findProgram(context.container, isProgram3D);
    if (!program) {
      return baseScope;
    }

    if (context.property === "model" && isModelComponent(context.container)) {
      return this.createScopeForNodes(program.models?.items ?? [], baseScope);
    }

    if (context.property === "sound") {
      return this.createScopeForNodes(program.sounds?.items ?? [], baseScope);
    }

    if (context.property === "entity" && isEntityCallTarget(context.container)) {
      return this.createScope([createRootEntityDescription(program.root)], baseScope);
    }

    if (context.property === "method" && isEntityCallTarget(context.container)) {
      return this.createScope([createCallMethodDescription("destroy")], baseScope);
    }

    if (
      (context.property === "left" || context.property === "right") &&
      isOverlapExpr(context.container)
    ) {
      return this.createNamedNodeScope(collectNamedEntities(program.root), baseScope);
    }

    if (context.property === "controller") {
      return this.createNamedNodeScope(collectSoundControllers(program.root), baseScope);
    }

    if (
      context.property === "target" &&
      (isGenericRefExpr(context.container) || isVec3RefExpr(context.container))
    ) {
      const controllerScope = this.createScopeForNodes(
        collectSoundControllers(program.root),
        baseScope,
      );
      return this.createScope(
        [
          createBuiltinScalarDescription("dt"),
          createBuiltinScalarDescription("time"),
          createBuiltinScalarDescription("width"),
          createBuiltinScalarDescription("height"),
          createPointerTargetDescription(),
          createRootEntityDescription(program.root),
          createStateTargetDescription(),
        ],
        controllerScope,
      );
    }

    if (
      context.property === "member" &&
      (isPropertyAccess(context.container) || isCallAccess(context.container))
    ) {
      const owner = context.container.$container;
      if (isGenericRefExpr(owner) || isVec3RefExpr(owner)) {
        if (isStateTarget(owner.target.ref)) {
          return this.createScopeForNodes(findEntity(owner)?.states ?? [], baseScope);
        }
        return this.createScope(getAccessMemberDescriptions(owner, context.container), baseScope);
      }
    }

    return baseScope;
  }

  private createNamedNodeScope(
    nodes: Array<{ name: string } & import("langium").AstNode>,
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
    type: root.$type,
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

  if (isBuiltinScalar(target)) {
    return [];
  }

  if (isPointerTarget(target)) {
    if (currentIsCall || prefix.length > 0) {
      return [];
    }

    return ["x", "y", "z"].map(createAccessTargetDescription);
  }

  if (isStateTarget(target)) {
    if (currentIsCall || prefix.length > 0) {
      return [];
    }
    return [];
  }

  if (isEntity(target)) {
    if (currentIsCall) {
      return [];
    }

    if (prefix.length === 0) {
      return getEntityAccessPropertyNames(target).map(createAccessTargetDescription);
    }

    if (prefix.length === 1) {
      const first = getAccessMemberName(prefix[0]);
      if (first === "pos" || first === "rotate" || first === "scale") {
        return ["x", "y", "z"].map(createAccessTargetDescription);
      }
    }
  }

  if (isSoundControllerSystem(target)) {
    if (prefix.length > 0) {
      return [];
    }

    return (currentIsCall ? ["time", "duration"] : ["paused", "volume", "speed"]).map(
      createAccessTargetDescription,
    );
  }

  return [];
}

function getEntityAccessPropertyNames(entity: Entity): string[] {
  const members: string[] = [];
  if (entity.components.some((component) => component.$type === "Pos3DComponent")) {
    members.push("pos");
  }
  if (entity.components.some((component) => component.$type === "Rotate3DComponent")) {
    members.push("rotate");
  }
  if (entity.components.some((component) => component.$type === "Scale3DComponent")) {
    members.push("scale");
  }
  return members;
}
