import T from "typebox";

import {
  getBindingValueType,
  isValidBindingPath,
  getEventBindingTree,
  getEntityBindingTree,
  getSoundControllerBindingTree,
  type BindingValueType,
} from "@7play/types/schema/binding-ref";
import { System as SystemSchema } from "@7play/types/schema/systems";
import type { CompiledInput, SemanticValidationError } from "./validation-types";
import type {
  BooleanExprInput,
  BindingPathSegmentInput,
  BindingRefInput,
  ScalarExprInput,
  StringExprInput,
  Vec2ExprInput,
} from "@7play/types/schema/types";
import { collectEntitiesById, visitEntityTree } from "../entity-tree";

type SystemInput = T.Static<typeof SystemSchema>;
type LocalScope = Map<string, BindingValueType>;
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
      (!("path" in value) || Array.isArray(value.path))) ||
    ("localId" in value &&
      typeof value.localId === "string" &&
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
  return typeof value === "object" && value !== null && "type" in value && value.type === "vec2";
};

const isUnitVec2Expr = (value: unknown): value is Extract<Vec2ExprInput, { type: "unit" }> => {
  return typeof value === "object" && value !== null && "type" in value && value.type === "unit";
};

const isScaleVec2Expr = (value: unknown): value is Extract<Vec2ExprInput, { type: "scale" }> => {
  return typeof value === "object" && value !== null && "type" in value && value.type === "scale";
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
    (value.type === "add" || value.type === "sub" || value.type === "mul" || value.type === "div")
  );
};

const isExprType = <T extends string>(value: unknown, type: T): value is ExprWithType<T> => {
  return typeof value === "object" && value !== null && "type" in value && value.type === type;
};

const isCallSegment = (value: unknown): value is { type: "call"; name: string } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "call" &&
    "name" in value
  );
};

const isBooleanNotExpr = (value: unknown): value is Extract<BooleanExprInput, { type: "not" }> => {
  return (
    typeof value === "object" && value !== null && "value" in value && isExprType(value, "not")
  );
};

const isBooleanScalarComparisonExpr = (
  value: unknown,
): value is Extract<BooleanExprInput, { type: "eq" | "ne" | "gt" | "gte" | "lt" | "lte" }> => {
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
    typeof value === "object" && value !== null && "target" in value && isExprType(value, "call")
  );
};

const isStringConcatExpr = (
  value: unknown,
): value is Extract<StringExprInput, { type: "concat" }> => {
  return (
    typeof value === "object" && value !== null && "parts" in value && isExprType(value, "concat")
  );
};

const isStringIfExpr = (value: unknown): value is Extract<StringExprInput, { type: "if" }> => {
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

export const validateBindingReferences = (data: CompiledInput): SemanticValidationError[] => {
  const errors: SemanticValidationError[] = [];
  const entitiesById = collectEntitiesById(data.root);
  const soundIds = new Set((data.sounds ?? []).map((sound) => sound.id));
  const eventsById = new Map<string, NonNullable<CompiledInput["root"]["events"]>[number]>();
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

  const getLocalBindingTree = (valueType: BindingValueType) => {
    if (valueType === "vec2") {
      return {
        valueType: "vec2" as const,
        properties: {
          x: { valueType: "number" as const },
          y: { valueType: "number" as const },
        },
        methods: {
          isZero: { valueType: "boolean" as const },
          scale: { valueType: "vec2" as const },
          unit: { valueType: "vec2" as const },
        },
      };
    }

    return {
      valueType,
    };
  };

  const resolveBindingValueType = (
    value: BindingRefInput,
    localScope: LocalScope,
  ): BindingValueType | undefined => {
    if ("localId" in value) {
      const localType = localScope.get(value.localId);
      if (!localType) {
        return undefined;
      }

      if (!value.path || value.path.length === 0) {
        return localType;
      }

      return getBindingValueType(getLocalBindingTree(localType), value.path);
    }

    if ("entityId" in value) {
      const entity = entitiesById.get(value.entityId);
      if (!entity) {
        return undefined;
      }

      if (!value.path || value.path.length === 0) {
        return undefined;
      }

      return getBindingValueType(getEntityBindingTree(entity.components), value.path);
    }

    if ("soundControllerId" in value) {
      if (!value.path || value.path.length === 0) {
        return undefined;
      }

      return getBindingValueType(getSoundControllerBindingTree(), value.path);
    }

    if (!value.path || value.path.length === 0) {
      return undefined;
    }

    return getBindingValueType(getEventBindingTree(), value.path);
  };

  const inferValueType = (value: unknown, localScope: LocalScope): BindingValueType | undefined => {
    if (typeof value === "string") {
      return "string";
    }

    if (typeof value === "boolean") {
      return "boolean";
    }

    if (typeof value === "number") {
      return "number";
    }

    if (isBindingRef(value)) {
      return resolveBindingValueType(value, localScope);
    }

    if (
      isExprType(value, "is-key-down") ||
      isBooleanNotExpr(value) ||
      isBooleanScalarComparisonExpr(value)
    ) {
      return "boolean";
    }

    if (isStringConcatExpr(value) || isStringIfExpr(value) || isStringFixedExpr(value)) {
      return "string";
    }

    if (
      isExprType(value, "dt") ||
      isExprType(value, "width") ||
      isExprType(value, "height") ||
      isScalarBinaryExpr(value)
    ) {
      return "number";
    }

    if (
      isVec2Literal(value) ||
      isVec2ConstructorExpr(value) ||
      isExprType(value, "center") ||
      isUnitVec2Expr(value) ||
      isScaleVec2Expr(value)
    ) {
      return "vec2";
    }

    if (isValueCallExpr(value)) {
      return resolveBindingValueType(value.target, localScope);
    }

    return undefined;
  };

  const validateBindingRef = (value: unknown, instancePath: string, localScope: LocalScope) => {
    if (!isBindingRef(value)) {
      return;
    }
    validateTypedBindingRef(value, instancePath, localScope);
  };

  const validateTypedBindingRef = (
    value: BindingRefInput,
    instancePath: string,
    localScope: LocalScope,
    expectedType?: BindingValueType,
  ) => {
    const expectedTypeMessage = expectedType ? ` and resolve to a ${expectedType} value` : "";

    if ("localId" in value) {
      const localType = localScope.get(value.localId);

      if (!localType) {
        errors.push({
          instancePath: `${instancePath}/localId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing local id "${value.localId}"`,
          params: {
            localId: value.localId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return;
      }

      if (!value.path || value.path.length === 0) {
        if (localType !== expectedType) {
          errors.push({
            instancePath,
            keyword: "bindingReferencesExist",
            message: `must reference local "${value.localId}" as a ${expectedType} value`,
            params: {
              localId: value.localId,
              expectedType,
              actualType: localType,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
        return;
      }

      const bindingTree = getLocalBindingTree(localType);

      if (isValidBindingPath(bindingTree, value.path)) {
        if (expectedType) {
          const actualType = getBindingValueType(bindingTree, value.path);
          if (actualType === expectedType) {
            return;
          }

          errors.push({
            instancePath: `${instancePath}/path`,
            keyword: "bindingReferencesExist",
            message: `must reference a valid binding path on local "${value.localId}" that resolves to a ${expectedType} value`,
            params: {
              localId: value.localId,
              path: value.path,
              expectedType,
              actualType,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
        return;
      }

      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: `must reference a valid binding path on local "${value.localId}"${expectedTypeMessage}`,
        params: {
          localId: value.localId,
          path: value.path,
          expectedType,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return;
    }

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

      if (isValidBindingPath(getEntityBindingTree(entity.components), value.path)) {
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
          const actualType = getBindingValueType(getSoundControllerBindingTree(), value.path);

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

  const validateArgs = (args: unknown[], instancePath: string, localScope: LocalScope) => {
    for (const [argIndex, arg] of args.entries()) {
      validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
    }
  };

  const validateStringExpr = (value: unknown, instancePath: string, localScope: LocalScope) => {
    if (typeof value === "string") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, localScope, "string");
      return;
    }

    if (isStringConcatExpr(value)) {
      for (const [partIndex, part] of value.parts.entries()) {
        validateStringExpr(part, `${instancePath}/parts/${partIndex}`, localScope);
      }
      return;
    }

    if (isStringIfExpr(value)) {
      validateBooleanExpr(value.condition, `${instancePath}/condition`, localScope);
      validateStringExpr(value.then, `${instancePath}/then`, localScope);
      validateStringExpr(value.else, `${instancePath}/else`, localScope);
      return;
    }

    if (isStringFixedExpr(value)) {
      validateScalarExpr(value.value, `${instancePath}/value`, localScope);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, localScope, "string");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
      }
      return;
    }

    errors.push({
      instancePath,
      keyword: "expressionType",
      message: "must be a valid string expression",
      params: {
        expectedType: "string",
        value,
      },
      schemaPath: "#/expressionType",
    });
  };

  const validateBooleanExpr = (value: unknown, instancePath: string, localScope: LocalScope) => {
    if (typeof value === "boolean") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, localScope, "boolean");
      return;
    }

    if (isExprType(value, "is-key-down")) {
      return;
    }

    if (isBooleanNotExpr(value)) {
      validateBooleanExpr(value.value, `${instancePath}/value`, localScope);
      return;
    }

    if (isBooleanScalarComparisonExpr(value)) {
      validateScalarExpr(value.left, `${instancePath}/left`, localScope);
      validateScalarExpr(value.right, `${instancePath}/right`, localScope);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, localScope, "boolean");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
      }
      return;
    }

    errors.push({
      instancePath,
      keyword: "expressionType",
      message: "must be a valid boolean expression",
      params: {
        expectedType: "boolean",
        value,
      },
      schemaPath: "#/expressionType",
    });
  };

  const validateScalarExpr = (value: unknown, instancePath: string, localScope: LocalScope) => {
    if (typeof value === "number") {
      return;
    }

    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, localScope, "number");
      return;
    }

    if (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      (value.type === "dt" || value.type === "width" || value.type === "height")
    ) {
      return;
    }

    if (isScalarBinaryExpr(value)) {
      validateScalarExpr(value.left, `${instancePath}/left`, localScope);
      validateScalarExpr(value.right, `${instancePath}/right`, localScope);
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, localScope, "number");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
      }
      return;
    }

    errors.push({
      instancePath,
      keyword: "expressionType",
      message: "must be a valid number expression",
      params: {
        expectedType: "number",
        value,
      },
      schemaPath: "#/expressionType",
    });
  };

  const validateVec2Expr = (value: unknown, instancePath: string, localScope: LocalScope) => {
    if (isBindingRef(value)) {
      validateTypedBindingRef(value, instancePath, localScope, "vec2");
      return;
    }

    if (isVec2Literal(value)) {
      return;
    }

    if (isVec2ConstructorExpr(value)) {
      validateScalarExpr(value.x, `${instancePath}/x`, localScope);
      validateScalarExpr(value.y, `${instancePath}/y`, localScope);
      return;
    }

    if (isExprType(value, "center")) {
      return;
    }

    if (isValueCallExpr(value)) {
      validateCallTarget(value.target, `${instancePath}/target`, localScope, "vec2");
      for (const [argIndex, arg] of (value.args ?? []).entries()) {
        validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
      }
      return;
    }

    if (isUnitVec2Expr(value)) {
      validateVec2Expr(value.value, `${instancePath}/value`, localScope);
      return;
    }

    if (isScaleVec2Expr(value)) {
      validateVec2Expr(value.value, `${instancePath}/value`, localScope);
      validateScalarExpr(value.by, `${instancePath}/by`, localScope);
      return;
    }

    errors.push({
      instancePath,
      keyword: "expressionType",
      message: "must be a valid vec2 expression",
      params: {
        expectedType: "vec2",
        value,
      },
      schemaPath: "#/expressionType",
    });
  };

  const validateValueExpr = (value: unknown, instancePath: string, localScope: LocalScope) => {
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
          validateBindingRef(value, instancePath, localScope);
          return;
        }

        if (isBooleanNotExpr(value)) {
          validateBooleanExpr(value, instancePath, localScope);
          return;
        }

        if (isBooleanScalarComparisonExpr(value)) {
          validateBooleanExpr(value, instancePath, localScope);
          return;
        }

        if (isStringConcatExpr(value) || isStringIfExpr(value) || isStringFixedExpr(value)) {
          validateStringExpr(value, instancePath, localScope);
          return;
        }

        if (
          isExprType(value, "dt") ||
          isExprType(value, "width") ||
          isExprType(value, "height") ||
          isScalarBinaryExpr(value) ||
          isValueCallExpr(value)
        ) {
          validateScalarExpr(value, instancePath, localScope);
          return;
        }

        validateVec2Expr(value as Vec2ExprInput, instancePath, localScope);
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
    localScope: LocalScope,
    expectedType?: BindingValueType,
  ) => {
    if (expectedType) {
      validateTypedBindingRef(target, instancePath, localScope, expectedType);
    } else {
      validateBindingRef(target, instancePath, localScope);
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

  const validateSetTarget = (
    target: BindingRefInput,
    instancePath: string,
    localScope: LocalScope,
  ) => {
    if ("localId" in target) {
      const localType = localScope.get(target.localId);

      if (!localType) {
        errors.push({
          instancePath: `${instancePath}/localId`,
          keyword: "bindingReferencesExist",
          message: `must reference an existing local id "${target.localId}"`,
          params: {
            localId: target.localId,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      if (!target.path || target.path.length === 0) {
        return localType;
      }

      const bindingTree = getLocalBindingTree(localType);

      if (!target.path || !isValidBindingPath(bindingTree, target.path)) {
        errors.push({
          instancePath: `${instancePath}/path`,
          keyword: "bindingReferencesExist",
          message: `must reference a valid writable binding path on local "${target.localId}"`,
          params: {
            localId: target.localId,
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
          message: `must reference a writable boolean, number, string or vec2 binding path on local "${target.localId}"`,
          params: {
            localId: target.localId,
            path: target.path,
            valueType,
          },
          schemaPath: "#/bindingReferencesExist",
        });
        return undefined;
      }

      return valueType;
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

      if (valueType !== "boolean" && valueType !== "number" && valueType !== "string") {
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

  const validateSystem = (
    system: SystemInput,
    instancePath: string,
    localScope: LocalScope,
    entityId: string,
  ) => {
    switch (system.type) {
      case "debug-log":
        validateArgs(system.args, instancePath, localScope);
        return;
      case "kaboom":
        validateVec2Expr(system.position, `${instancePath}/position`, localScope);
        return;
      case "move":
        validateEntityCapability(
          system.entityId ?? entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateVec2Expr(system.by, `${instancePath}/by`, localScope);
        return;
      case "rotate":
        validateEntityCapability(
          system.entityId ?? entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        validateScalarExpr(system.by, `${instancePath}/by`, localScope);
        return;
      case "let":
        validateValueExpr(system.value, `${instancePath}/value`, localScope);
        const inferredType = inferValueType(system.value, localScope);
        if (inferredType) {
          localScope.set(system.id, inferredType);
        }
        return;
      case "set": {
        const targetType = validateSetTarget(system.target, `${instancePath}/target`, localScope);

        if (targetType === "number") {
          validateScalarExpr(system.value, `${instancePath}/value`, localScope);
          return;
        }

        if (targetType === "boolean") {
          validateBooleanExpr(system.value, `${instancePath}/value`, localScope);
          return;
        }

        if (targetType === "vec2") {
          validateVec2Expr(system.value, `${instancePath}/value`, localScope);
        }

        if (targetType === "string") {
          validateStringExpr(system.value, `${instancePath}/value`, localScope);
        }
        return;
      }
      case "constant-velocity":
        validateEntityCapability(
          system.entityId ?? entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateVec2Expr(system.velocity, `${instancePath}/velocity`, localScope);
        return;
      case "spin":
        validateEntityCapability(
          system.entityId ?? entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        validateScalarExpr(system.speed, `${instancePath}/speed`, localScope);
        return;
      case "arrow-keys-movement":
        validateEntityCapability(
          system.entityId ?? entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        validateScalarExpr(system.speed, `${instancePath}/speed`, localScope);
        return;
      case "set-volume":
        validateScalarExpr(system.value, `${instancePath}/value`, localScope);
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
        validateVec2Expr(system.pos, `${instancePath}/pos`, localScope);
        validateScalarExpr(system.width, `${instancePath}/width`, localScope);
        validateScalarExpr(system.height, `${instancePath}/height`, localScope);
        return;
      case "call":
        validateCallTarget(system.target, `${instancePath}/target`, localScope);
        for (const [argIndex, arg] of system?.args?.entries() ?? []) {
          validateValueExpr(arg, `${instancePath}/args/${argIndex}`, localScope);
        }
        return;
      case "if":
        validateBooleanExpr(
          system.condition as BooleanExprInput,
          `${instancePath}/condition`,
          localScope,
        );
        for (const [systemIndex, nestedSystem] of (system.then as SystemInput[]).entries()) {
          validateSystem(
            nestedSystem,
            `${instancePath}/then/${systemIndex}`,
            new Map(localScope),
            entityId,
          );
        }
        for (const [systemIndex, nestedSystem] of (
          (system.else ?? []) as SystemInput[]
        ).entries()) {
          validateSystem(
            nestedSystem,
            `${instancePath}/else/${systemIndex}`,
            new Map(localScope),
            entityId,
          );
        }
        return;
      case "resume-sound":
      case "pause-sound":
      case "toggle-sound":
        validateBindingRef(system.controller, `${instancePath}/controller`, localScope);
        return;
    }
  };

  visitEntityTree(data.root, (entity, entityPath) => {
    for (const [componentIndex, component] of (entity.components ?? []).entries()) {
      if (component.type === "text" && component.content !== undefined) {
        validateStringExpr(
          component.content,
          `/${[...entityPath, "components", componentIndex, "content"].join("/")}`,
          new Map(),
        );
      }

      if (component.type === "pos") {
        validateVec2Expr(
          component.pos,
          `/${[...entityPath, "components", componentIndex, "pos"].join("/")}`,
          new Map(),
        );
      }
    }

    const systemScope: LocalScope = new Map();
    for (const [systemIndex, system] of ((entity.systems ?? []) as SystemInput[]).entries()) {
      validateSystem(
        system,
        `/${[...entityPath, "systems", systemIndex].join("/")}`,
        systemScope,
        entity.id,
      );
    }

    for (const [eventIndex, event] of (entity.events ?? []).entries()) {
      const callbackScope: LocalScope = new Map();
      for (const [callbackIndex, callback] of (event.callbacks as SystemInput[]).entries()) {
        const callbackPath = `/${[
          ...entityPath,
          "events",
          eventIndex,
          "callbacks",
          callbackIndex,
        ].join("/")}`;

        validateSystem(callback, callbackPath, callbackScope, entity.id);
      }
    }
  });

  return errors;
};
