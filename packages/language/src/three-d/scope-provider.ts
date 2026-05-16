import type { AstNodeDescription, ReferenceInfo } from "langium";
import { DefaultScopeProvider, URI } from "langium";
import {
  isBuiltinScalar,
  isCallAccess,
  isEntityCallTarget,
  isEntity,
  isGenericRefExpr,
  isProgram3D,
  isPointerTarget,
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
import { findEntity } from "@/services/find-entity";
import type { SevenPlay3DServices } from "@/three-d/services";
import { analyze3DAstNode, lower3DEntity } from "@/three-d/lowering/analysis";
import { is3DVectorAccessProperty } from "@/three-d/lowering/types";

const ROOT_ENTITY_NAME = "root";

export class SevenPlay3DScopeProvider extends DefaultScopeProvider {
  constructor(services: SevenPlay3DServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);

    if (
      (context.property === "dragging" && context.container.$type === "DraggableComponent") ||
      ((context.property === "carried" || context.property === "capacity") &&
        context.container.$type === "CarrierComponent") ||
      (context.property === "amount" && context.container.$type === "CollectorComponent") ||
      (context.property === "unlocked" && context.container.$type === "ActivatableComponent") ||
      (context.property === "stock" && context.container.$type === "SourceZoneComponent") ||
      ((context.property === "progress" ||
        context.property === "goal" ||
        context.property === "complete" ||
        context.property === "hovered") &&
        context.container.$type === "BuildZoneComponent")
    ) {
      return this.createScopeForNodes(findEntity(context.container)?.states ?? [], baseScope);
    }

    const analysis = analyze3DAstNode(context.container);
    if (!analysis || !isProgram3D(analysis.program)) {
      return baseScope;
    }
    const { program } = analysis;

    if (
      context.property === "worker" &&
      (context.container.$type === "CollectIntoSystem" ||
        context.container.$type === "DepositIntoSystem")
    ) {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "target" && context.container.$type === "UnlockOnCompleteSystem") {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "target" && context.container.$type === "RevealOnCompleteSystem") {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "target" && context.container.$type === "CameraFollowConfig") {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "model" && context.container.$type === "ModelComponent") {
      return this.createScopeForNodes(program.models?.items ?? [], baseScope);
    }

    if (context.property === "prefab") {
      return this.createScopeForNodes(program.prefabs?.items ?? [], baseScope);
    }

    if (context.property === "sound") {
      return this.createScopeForNodes(program.sounds?.items ?? [], baseScope);
    }

    if (
      context.property === "target" &&
      (context.container.$type === "Enter3DEvent" || context.container.$type === "Exit3DEvent")
    ) {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "entity" && isEntityCallTarget(context.container)) {
      return this.createScope([createRootEntityDescription(program.root)], baseScope);
    }

    if (context.property === "method" && isEntityCallTarget(context.container)) {
      return this.createScope([createCallMethodDescription("destroy")], baseScope);
    }

    if (
      (context.property === "left" || context.property === "right") &&
      context.container.$type === "OverlapExpr"
    ) {
      return this.createNamedNodeScope(analysis.namedEntities, baseScope);
    }

    if (context.property === "controller") {
      return this.createNamedNodeScope(analysis.soundControllers, baseScope);
    }

    if (
      context.property === "target" &&
      (context.container.$type === "GenericRefExpr" || context.container.$type === "Vec3RefExpr")
    ) {
      const controllerScope = this.createScopeForNodes(analysis.soundControllers, baseScope);
      return this.createScope(
        [
          createBuiltinScalarDescription("dt"),
          createBuiltinScalarDescription("time"),
          createBuiltinScalarDescription("width"),
          createBuiltinScalarDescription("height"),
          createPointerTargetDescription(),
          createRootEntityDescription(program.root),
          createStateTargetDescription(),
          ...analysis.namedEntities.map((entity) => ({
            node: entity,
            name: entity.name,
            type: entity.$type,
            documentUri: entity.$document?.uri ?? URI.parse("memory:///seven-play-named-entity"),
            path: entity.name,
          })),
        ],
        controllerScope,
      );
    }

    if (
      context.property === "member" &&
      (context.container.$type === "PropertyAccess" || context.container.$type === "CallAccess")
    ) {
      const owner = context.container.$container;
      if (isGenericRefExpr(owner) || isVec3RefExpr(owner)) {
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
    const lowered = lower3DEntity(target);
    if (currentIsCall) {
      return [];
    }

    if (prefix.length === 0) {
      return ["state", ...lowered.members.accessProperties].map(createAccessTargetDescription);
    }

    if (prefix.length === 1) {
      const first = getAccessMemberName(prefix[0]);
      if (first === "state") {
        return target.states.map((state) => createAccessTargetDescription(state.name));
      }
      if (is3DVectorAccessProperty(first)) {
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
