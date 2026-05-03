import {
  getBindingValueType,
  isValidBindingPath,
  getEventBindingTree,
  getEntityBindingTree,
  type BindingValueType,
} from "../schema/binding-ref";
import type {
  CompiledInput,
  SemanticValidationError,
} from "./validation-types";
import type { BindingRefInput, Vec2ExprInput } from "../schema/types";
import { collectEntitiesById, visitEntityTree } from "../compiler/entity-tree";

type SystemInput = NonNullable<CompiledInput["root"]["systems"]>[number];

const isBindingRef = (value: unknown): value is BindingRefInput => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("type" in value) || value.type !== "binding-ref") {
    return false;
  }

  if (!("path" in value) || !Array.isArray(value.path)) {
    return false;
  }

  return (
    ("entityId" in value && typeof value.entityId === "string") ||
    ("eventId" in value && typeof value.eventId === "string")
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

export const validateBindingReferences = (
  data: CompiledInput,
): SemanticValidationError[] => {
  const errors: SemanticValidationError[] = [];
  const entitiesById = collectEntitiesById(data.root);
  const eventsById = new Map<
    string,
    NonNullable<CompiledInput["root"]["events"]>[number]
  >();

  visitEntityTree(data.root, (entity) => {
    for (const event of entity.events ?? []) {
      eventsById.set(event.id, event);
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
      value.type === "dt"
    ) {
      return;
    }

    if (isScalarBinaryExpr(value)) {
      validateScalarExpr(value.left, `${instancePath}/left`);
      validateScalarExpr(value.right, `${instancePath}/right`);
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

        validateVec2Expr(value as Vec2ExprInput, instancePath);
    }
  };

  const validateEntityCapability = (
    entityId: string,
    path: BindingRefInput["path"],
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

  const validateSetTarget = (target: BindingRefInput, instancePath: string) => {
    if (!("entityId" in target)) {
      errors.push({
        instancePath: `${instancePath}/eventId`,
        keyword: "bindingReferencesExist",
        message: "must reference an entity binding path for assignment",
        params: {
          path: target.path,
        },
        schemaPath: "#/bindingReferencesExist",
      });
      return undefined;
    }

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
      valueType !== "number" &&
      valueType !== "vec2" &&
      valueType !== "string"
    ) {
      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: `must reference a writable number, string or vec2 binding path on entity "${target.entityId}"`,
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
  };

  const validateSystem = (system: SystemInput, instancePath: string) => {
    switch (system.type) {
      case "debug-log":
      case "kaboom":
        validateArgs(system.args, instancePath);
        return;
      case "destroy":
        validateBindingRef(system.args, `${instancePath}/args`);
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
    }
  };

  visitEntityTree(data.root, (entity, entityPath) => {
    for (const [systemIndex, system] of (entity.systems ?? []).entries()) {
      validateSystem(
        system,
        `/${[...entityPath, "systems", systemIndex].join("/")}`,
      );
    }

    for (const [eventIndex, event] of (entity.events ?? []).entries()) {
      for (const [callbackIndex, callback] of event.callbacks.entries()) {
        const callbackPath = `/${[
          ...entityPath,
          "events",
          eventIndex,
          "callbacks",
          callbackIndex,
        ].join("/")}`;

        if (callback.type === "binding-ref") {
          validateBindingRef(callback, callbackPath);
          continue;
        }

        validateSystem(callback, callbackPath);
      }
    }
  });

  return errors;
};
