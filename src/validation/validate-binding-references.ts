import T from "typebox";

import {
  getBindingValueType,
  isValidBindingPath,
  getEventBindingTree,
  getEntityBindingTree,
  getSoundControllerBindingTree,
  type BindingValueType,
} from "../schema/binding-ref";
import { System as SystemSchema } from "../schema/systems";
import type {
  CompiledInput,
  SemanticValidationError,
} from "./validation-types";
import type {
  BooleanExprInput,
  BindingPathSegmentInput,
  BindingRefInput,
  ScalarExprInput,
  StringExprInput,
  Vec2ExprInput,
} from "../schema/types";
import { collectEntitiesById, visitEntityTree } from "../compiler/entity-tree";

type SystemInput = T.Static<typeof SystemSchema>;
type ExprWithType<T extends string> = {
  type: T;
};

const isBindingRef = (value: unknown): value is BindingRefInput => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("type" in value) || value.type !== "binding-ref") {
    return false;
  }

  return (
    ("entityId" in value &&
      typeof value.entityId === "string" &&
      "path" in value &&
      Array.isArray(value.path)) ||
    ("eventId" in value &&
      typeof value.eventId === "string" &&
      "path" in value &&
      Array.isArray(value.path)) ||
    ("soundControllerId" in value &&
      typeof value.soundControllerId === "string" &&
      (!("path" in value) || Array.isArray(value.path)))
  );
};

const isVec2Literal = (value: unknown): value is { x: number; y: number } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    "y" in value &&
    !("type" in value)
  );
};

const isVec2ConstructorExpr = (
  value: unknown,
): value is Extract<Vec2ExprInput, { type: "vec2" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "vec2"
  );
};

const isUnitVec2Expr = (
  value: unknown,
): value is Extract<Vec2ExprInput, { type: "unit" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "unit"
  );
};

const isScaleVec2Expr = (
  value: unknown,
): value is Extract<Vec2ExprInput, { type: "scale" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "scale"
  );
};

const isScalarBinaryExpr = (
  value: unknown,
): value is Extract<
  | BindingRefInput
  | { type: "dt" }
  | { type: "add"; left: unknown; right: unknown }
  | { type: "sub"; left: unknown; right: unknown }
  | { type: "mul"; left: unknown; right: unknown }
  | { type: "div"; left: unknown; right: unknown },
  { type: "add" | "sub" | "mul" | "div" }
> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    (value.type === "add" ||
      value.type === "sub" ||
      value.type === "mul" ||
      value.type === "div")
  );
};

const isExprType = <T extends string>(
  value: unknown,
  type: T,
): value is ExprWithType<T> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === type
  );
};

const isCallSegment = (
  value: unknown,
): value is { type: "call"; name: string } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "call" &&
    "name" in value
  );
};

const isBooleanNotExpr = (
  value: unknown,
): value is Extract<BooleanExprInput, { type: "not" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    isExprType(value, "not")
  );
};

const isBooleanScalarComparisonExpr = (
  value: unknown,
): value is Extract<
  BooleanExprInput,
  { type: "eq" | "ne" | "gt" | "gte" | "lt" | "lte" }
> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "left" in value &&
    "right" in value &&
    "type" in value &&
    (value.type === "eq" ||
      value.type === "ne" ||
      value.type === "gt" ||
      value.type === "gte" ||
      value.type === "lt" ||
      value.type === "lte")
  );
};

const isValueCallExpr = (
  value: unknown,
): value is Extract<
  BooleanExprInput | ScalarExprInput | StringExprInput | Vec2ExprInput,
  { type: "call" }
> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "target" in value &&
    isExprType(value, "call")
  );
};

const isStringConcatExpr = (
  value: unknown,
): value is Extract<StringExprInput, { type: "concat" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "parts" in value &&
    isExprType(value, "concat")
  );
};

const isStringIfExpr = (
  value: unknown,
): value is Extract<StringExprInput, { type: "if" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "condition" in value &&
    "then" in value &&
    "else" in value &&
    isExprType(value, "if")
  );
};

const isStringFixedExpr = (
  value: unknown,
): value is Extract<StringExprInput, { type: "fixed" }> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    "digits" in value &&
    isExprType(value, "fixed")
  );
};

export const validateBindingReferences = (
  data: CompiledInput,
): SemanticValidationError[] => {
  const errors: SemanticValidationError[] = [];
  const entitiesById = collectEntitiesById(data.root);
  const soundIds = new Set((data.sounds ?? []).map((sound) => sound.id));
  const eventsById = new Map<
    string,
    NonNullable<CompiledInput["root"]["events"]>[number]
  >();
  const soundControllerIds = new Set<string>();

  visitEntityTree(data.root, (entity) => {
    for (const event of entity.events ?? []) {
      eventsById.set(event.id, event);
    }

    for (const system of (entity.systems ?? []) as SystemInput[]) {
      if (system.type === "sound-controller") {
        soundControllerIds.add(system.id);
      }
    }
  });

  const validateBindingRef = (value: unknown, instancePath: string) => {
    if (!isBindingRef(value)) {
      return;
    }
    validateTypedBindingRef(value, instancePath);
  };

  const validateTypedBindingRef = (
    value: BindingRefInput,
    instancePath: string,
    expectedType?: BindingValueType,
  ) => {
    const expectedTypeMessage = expectedType
      ? ` and resolve to a ${expectedType} value`
      : "";

    if ("entityId" in value) {
      const entity = entitiesById.get(value.entityId);

      if (!entity) {
        errors.push({
          instancePath: `${instancePath}/entityId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing entity id "${value.entityId}"`,
          params: {
            entityId: value.entityId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return;
      }

      if (
        isValidBindingPath(getEntityBindingTree(entity.components), value.path)
      ) {
        if (expectedType) {
          const actualType = getBindingValueType(
            getEntityBindingTree(entity.components),
            value.path,
          );

          if (actualType === expectedType) {
            return;
          }

          errors.push({
            instancePath: `${instancePath}/path`,
            keyword: "bindingReferencesExist",
            message: `must reference a valid binding path on entity "${value.entityId}" that resolves to a ${expectedType} value`,
            params: {
              entityId: value.entityId,
              path: value.path,
              expectedType,
              actualType,
            },
            schemaPath: "#/bindingReferencesExist",
          });
          return;
        }

        return;
      }

      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: `must reference a valid binding path on entity "${value.entityId}"${expectedTypeMessage}`,
        params: {
          entityId: value.entityId,
          path: value.path,
          expectedType,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

    if ("soundControllerId" in value) {
      if (!soundControllerIds.has(value.soundControllerId)) {
        errors.push({
          instancePath: `${instancePath}/soundControllerId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing sound controller id "${value.soundControllerId}"`,
          params: {
            soundControllerId: value.soundControllerId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return;
      }

      if (!value.path || value.path.length === 0) {
        if (expectedType) {
          errors.push({
            instancePath,
            keyword: "bindingReferencesExist",
            message: `must reference a valid binding path on sound controller "${value.soundControllerId}" that resolves to a ${expectedType} value`,
            params: {
              soundControllerId: value.soundControllerId,
              expectedType,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
        return;
      }

      if (isValidBindingPath(getSoundControllerBindingTree(), value.path)) {
        if (expectedType) {
          const actualType = getBindingValueType(
            getSoundControllerBindingTree(),
            value.path,
          );

          if (actualType === expectedType) {
            return;
          }

          errors.push({
            instancePath: `${instancePath}/path`,
            keyword: "bindingReferencesExist",
            message: `must reference a valid binding path on sound controller "${value.soundControllerId}" that resolves to a ${expectedType} value`,
            params: {
              soundControllerId: value.soundControllerId,
              path: value.path,
              expectedType,
              actualType,
            },
            schemaPath: "#/bindingReferencesExist",
          });
          return;
        }

        return;
      }

      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: `must reference a valid binding path on sound controller "${value.soundControllerId}"${expectedTypeMessage}`,
        params: {
          soundControllerId: value.soundControllerId,
          path: value.path,
          expectedType,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

    const event = eventsById.get(value.eventId);

    if (!event) {
      errors.push({
        instancePath: `${instancePath}/eventId`,
        keyword: "bindingReferencesExist",
        message: `must reference an existing event id "${value.eventId}"`,
        params: {
          eventId: value.eventId,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

    if (isValidBindingPath(getEventBindingTree(), value.path)) {
      if (expectedType) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a valid binding path on event "${event.id}" that resolves to a ${expectedType} value`,
          params: {
            eventId: value.eventId,
            path: value.path,
            expectedType,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return;
      }

      return;
    }

    errors.push({
      instancePath: `${instancePath}/path`,
      keyword: "bindingReferencesExist",
      message: `must reference a valid binding path on event "${event.id}"`,
      params: {
        eventId: value.eventId,
        path: value.path,
      },
      schemaPath: "#/bindingReferencesExist",
    });
  };

  const validateArgs = (args: unknown[], instancePath: string) => {
    for (const [argIndex, arg] of args.entries()) {
      validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
    }
  };

  const validateStringExpr = (value: unknown, instancePath: string) => {
    if (typeof value === "string") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, "string");
      return;
    }

    if (isStringConcatExpr(value)) {
      for (const [partIndex, part] of value.parts.entries()) {
        validateStringExpr(part, `${instancePath}/parts/${partIndex}`);
      }
      return;
    }

    if (isStringIfExpr(value)) {
      validateBooleanExpr(value.condition, `${instancePath}/condition`);
      validateStringExpr(value.then, `${instancePath}/then`);
      validateStringExpr(value.else, `${instancePath}/else`);
      return;
    }

    if (isStringFixedExpr(value)) {
      validateScalarExpr(value.value, `${instancePath}/value`);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, "string");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
      }
      return;
    }
  };

  const validateBooleanExpr = (value: unknown, instancePath: string) => {
    if (typeof value === "boolean") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, "boolean");
      return;
    }

    if (isBooleanNotExpr(value)) {
      validateBooleanExpr(value.value, `${instancePath}/value`);
      return;
    }

    if (isBooleanScalarComparisonExpr(value)) {
      validateScalarExpr(value.left, `${instancePath}/left`);
      validateScalarExpr(value.right, `${instancePath}/right`);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, "boolean");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
      }
    }
  };

  const validateScalarExpr = (value: unknown, instancePath: string) => {
    if (typeof value === "number") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, "number");
      return;
    }

    if (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      (value.type === "dt" ||
        value.type === "width" ||
        value.type === "height")
    ) {
      return;
    }

    if (isScalarBinaryExpr(value)) {
      validateScalarExpr(value.left, `${instancePath}/left`);
      validateScalarExpr(value.right, `${instancePath}/right`);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, "number");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
      }
      return;
    }
  };

  const validateVec2Expr = (value: unknown, instancePath: string) => {
    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, "vec2");
      return;
    }

    if (isVec2Literal(value)) {
      return;
    }

    if (isVec2ConstructorExpr(value)) {
      validateScalarExpr(value.x, `${instancePath}/x`);
      validateScalarExpr(value.y, `${instancePath}/y`);
      return;
    }

    if (isExprType(value, "center")) {
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, "vec2");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
      }
      return;
    }

    if (isUnitVec2Expr(value)) {
      validateVec2Expr(value.value, `${instancePath}/value`);
      return;
    }

    if (isScaleVec2Expr(value)) {
      validateVec2Expr(value.value, `${instancePath}/value`);
      validateScalarExpr(value.by, `${instancePath}/by`);
    }
  };

  const validateValueExpr = (value: unknown, instancePath: string) => {
    switch (typeof value) {
      case "string":
      case "boolean":
      case "number":
        return;
      case "object":
        if (value === null) {
          return;
        }

        if (isBindingRef(value)) {
          validateBindingRef(value, instancePath);
          return;
        }

        if (isBooleanNotExpr(value)) {
          validateBooleanExpr(value, instancePath);
          return;
        }

        if (isBooleanScalarComparisonExpr(value)) {
          validateBooleanExpr(value, instancePath);
          return;
        }

        if (
          isStringConcatExpr(value) ||
          isStringIfExpr(value) ||
          isStringFixedExpr(value)
        ) {
          validateStringExpr(value, instancePath);
          return;
        }

        if (
          isExprType(value, "dt") ||
          isExprType(value, "width") ||
          isExprType(value, "height") ||
          isScalarBinaryExpr(value) ||
          isValueCallExpr(value)
        ) {
          validateScalarExpr(value, instancePath);
          return;
        }

        validateVec2Expr(value as Vec2ExprInput, instancePath);
    }
  };

  const validateEntityCapability = (
    entityId: string,
    path: BindingPathSegmentInput[],
    instancePath: string,
    message: string,
  ) => {
    const entity = entitiesById.get(entityId);

    if (!entity) {
      errors.push({
        instancePath,
        keyword: "bindingReferencesExist",
        message: `must reference an existing entity id "${entityId}"`,
        params: {
          entityId,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

    if (isValidBindingPath(getEntityBindingTree(entity.components), path)) {
      return;
    }

    errors.push({
      instancePath,
      keyword: "bindingReferencesExist",
      message,
      params: {
        entityId,
        path,
      },
      schemaPath: "#/bindingReferencesExist",
    });
  };

  const validateCallTarget = (
    target: BindingRefInput,
    instancePath: string,
    expectedType?: BindingValueType,
  ) => {
    if (expectedType) {
      validateTypedBindingRef(target, instancePath, expectedType);
    } else {
      validateBindingRef(target, instancePath);
    }

    if (!("path" in target) || !target.path || target.path.length === 0) {
      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: "must reference a callable binding path",
        params: {},
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

    const lastSegment = target.path[target.path.length - 1];
    if (!isCallSegment(lastSegment)) {
      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: "must reference a binding path ending in a method call",
        params: {
          path: target.path,
        },
        schemaPath: "#/bindingReferencesExist",
      });
    }
  };

  const validateSetTarget = (target: BindingRefInput, instancePath: string) => {
    if (!("path" in target) || !target.path || target.path.length === 0) {
      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: "must reference a writable binding path for assignment",
        params: {},
        schemaPath: "#/bindingReferencesExist",
      });
      return undefined;
    }

    if ("entityId" in target) {
      const entity = entitiesById.get(target.entityId);

      if (!entity) {
        errors.push({
          instancePath: `${instancePath}/entityId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing entity id "${target.entityId}"`,
          params: {
            entityId: target.entityId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      const bindingTree = getEntityBindingTree(entity.components);

      if (!isValidBindingPath(bindingTree, target.path)) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a valid writable binding path on entity "${target.entityId}"`,
          params: {
            entityId: target.entityId,
            path: target.path,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      const valueType = getBindingValueType(bindingTree, target.path);

      if (
        valueType !== "boolean" &&
        valueType !== "number" &&
        valueType !== "vec2" &&
        valueType !== "string"
      ) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a writable boolean, number, string or vec2 binding path on entity "${target.entityId}"`,
          params: {
            entityId: target.entityId,
            path: target.path,
            valueType,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      return valueType;
    }

    if ("soundControllerId" in target) {
      if (!soundControllerIds.has(target.soundControllerId)) {
        errors.push({
          instancePath: `${instancePath}/soundControllerId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing sound controller id "${target.soundControllerId}"`,
          params: {
            soundControllerId: target.soundControllerId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      const bindingTree = getSoundControllerBindingTree();

      if (!isValidBindingPath(bindingTree, target.path)) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a valid writable binding path on sound controller "${target.soundControllerId}"`,
          params: {
            soundControllerId: target.soundControllerId,
            path: target.path,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      const valueType = getBindingValueType(bindingTree, target.path);

      if (
        valueType !== "boolean" &&
        valueType !== "number" &&
        valueType !== "string"
      ) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a writable boolean, number or string binding path on sound controller "${target.soundControllerId}"`,
          params: {
            soundControllerId: target.soundControllerId,
            path: target.path,
            valueType,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      return valueType;
    }

    errors.push({
      instancePath: `${instancePath}/eventId`,
      keyword: "bindingReferencesExist",
      message: "must reference an entity or sound controller binding path for assignment",
      params: {},
      schemaPath: "#/bindingReferencesExist",
    });
    return undefined;
  };

  const validateSystem = (system: SystemInput, instancePath: string) => {
    switch (system.type) {
      case "debug-log":
      case "kaboom":
        validateArgs(system.args, instancePath);
        return;
      case "move":
        validateEntityCapability(
          system.entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateVec2Expr(system.by, `${instancePath}/by`);
        return;
      case "rotate":
        validateEntityCapability(
          system.entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        validateScalarExpr(system.by, `${instancePath}/by`);
        return;
      case "set": {
        const targetType = validateSetTarget(
          system.target,
          `${instancePath}/target`,
        );

        if (targetType === "number") {
          validateScalarExpr(system.value, `${instancePath}/value`);
          return;
        }

        if (targetType === "boolean") {
          validateBooleanExpr(system.value, `${instancePath}/value`);
          return;
        }

        if (targetType === "vec2") {
          validateVec2Expr(system.value, `${instancePath}/value`);
        }

        if (targetType === "string") {
          validateStringExpr(system.value, `${instancePath}/value`);
        }
        return;
      }
      case "constant-velocity":
        validateEntityCapability(
          system.entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateVec2Expr(system.velocity, `${instancePath}/velocity`);
        return;
      case "spin":
        validateEntityCapability(
          system.entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        validateScalarExpr(system.speed, `${instancePath}/speed`);
        return;
      case "arrow-keys-movement":
        validateEntityCapability(
          system.entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateScalarExpr(system.speed, `${instancePath}/speed`);
        return;
      case "set-volume":
        validateScalarExpr(system.value, `${instancePath}/value`);
        return;
      case "sound-controller":
        if (!soundIds.has(system.soundId)) {
          errors.push({
            instancePath: `${instancePath}/soundId`,
            keyword: "bindingReferencesExist",
            message: `must reference an existing sound id "${system.soundId}"`,
            params: {
              soundId: system.soundId,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
        return;
      case "play-sound-once":
        if (!soundIds.has(system.soundId)) {
          errors.push({
            instancePath: `${instancePath}/soundId`,
            keyword: "bindingReferencesExist",
            message: `must reference an existing sound id "${system.soundId}"`,
            params: {
              soundId: system.soundId,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
        return;
      case "draw-rect":
        validateVec2Expr(system.pos, `${instancePath}/pos`);
        validateScalarExpr(system.width, `${instancePath}/width`);
        validateScalarExpr(system.height, `${instancePath}/height`);
        return;
      case "call":
        validateCallTarget(system.target, `${instancePath}/target`);
        for (const [argIndex, arg] of system.args.entries()) {
          validateValueExpr(arg, `${instancePath}/args/${argIndex}`);
        }
        return;
      case "if":
        validateBooleanExpr(
          system.condition as BooleanExprInput,
          `${instancePath}/condition`,
        );
        for (const [systemIndex, nestedSystem] of (system.then as SystemInput[]).entries()) {
          validateSystem(nestedSystem, `${instancePath}/then/${systemIndex}`);
        }
        for (const [systemIndex, nestedSystem] of ((system.else ?? []) as SystemInput[]).entries()) {
          validateSystem(nestedSystem, `${instancePath}/else/${systemIndex}`);
        }
        return;
      case "resume-sound":
      case "pause-sound":
      case "toggle-sound":
        validateBindingRef(system.controller, `${instancePath}/controller`);
        return;
    }
  };

  visitEntityTree(data.root, (entity, entityPath) => {
    for (const [componentIndex, component] of (entity.components ?? []).entries()) {
      if (component.type === "text" && component.content !== undefined) {
        validateStringExpr(
          component.content,
          `/${[...entityPath, "components", componentIndex, "content"].join("/")}`,
        );
      }

      if (component.type === "pos") {
        validateVec2Expr(
          component.pos,
          `/${[...entityPath, "components", componentIndex, "pos"].join("/")}`,
        );
      }
    }

    for (const [systemIndex, system] of ((entity.systems ?? []) as SystemInput[]).entries()) {
      validateSystem(
        system,
        `/${[...entityPath, "systems", systemIndex].join("/")}`,
      );
    }

    for (const [eventIndex, event] of (entity.events ?? []).entries()) {
      for (const [callbackIndex, callback] of (event.callbacks as SystemInput[]).entries()) {
        const callbackPath = `/${[
          ...entityPath,
          "events",
          eventIndex,
          "callbacks",
          callbackIndex,
        ].join("/")}`;

        validateSystem(callback, callbackPath);
      }
    }
  });

  return errors;
};
