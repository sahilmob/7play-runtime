import {
  isValidBindingPath,
  getEventBindingTree,
  getEntityBindingTree,
} from "./binding-ref";
import type {
  CompiledInput,
  SemanticValidationError,
} from "./validation-types";
import type { BindingRefInput } from "./schema";
import { collectEntitiesById, visitEntityTree } from "./entity-tree";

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
        return;
      }

      errors.push({
        instancePath: `${instancePath}/path`,
        keyword: "bindingReferencesExist",
        message: `must reference a valid binding path on entity "${value.entityId}"`,
        params: {
          entityId: value.entityId,
          path: value.path,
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
      validateBindingRef(arg, `${instancePath}/args/${argIndex}`);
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
        if (
          typeof system.by === "object" &&
          system.by !== null &&
          "type" in system.by &&
          system.by.type === "binding-ref"
        ) {
          validateBindingRef(system.by, `${instancePath}/by`);
        }
        return;
      case "rotate":
        validateEntityCapability(
          system.entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        return;
      case "constant-velocity":
        validateEntityCapability(
          system.entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
        if (
          typeof system.velocity === "object" &&
          system.velocity !== null &&
          "type" in system.velocity &&
          system.velocity.type === "binding-ref"
        ) {
          validateBindingRef(system.velocity, `${instancePath}/velocity`);
        }
        return;
      case "spin":
        validateEntityCapability(
          system.entityId,
          ["angle"],
          `${instancePath}/entityId`,
          `must reference an entity that exposes angle`,
        );
        return;
      case "arrow-keys-movement":
        validateEntityCapability(
          system.entityId,
          [{ type: "call", name: "move" }],
          `${instancePath}/entityId`,
          `must reference an entity that exposes move()`,
        );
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
