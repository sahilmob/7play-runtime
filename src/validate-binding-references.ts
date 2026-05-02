import {
  getEntityBindingTree,
  getEventBindingTree,
  isValidBindingPath,
} from "./binding-ref";
import type { BindingRefInput } from "./schema";
import type { CompiledInput, SemanticValidationError } from "./validation-types";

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
  const entitiesById = new Map(
    (data.entities ?? []).map((entity) => [entity.id, entity]),
  );
  const eventsById = new Map((data.events ?? []).map((event) => [event.id, event]));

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

      if (isValidBindingPath(getEntityBindingTree(entity.components), value.path)) {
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

  const validateDebugLogArgs = (args: unknown[], instancePath: string) => {
    for (const [argIndex, arg] of args.entries()) {
      validateBindingRef(arg, `${instancePath}/args/${argIndex}`);
    }
  };

  for (const [systemIndex, system] of (data.systems ?? []).entries()) {
    if (system.type === "debug-log") {
      validateDebugLogArgs(system.args, `/systems/${systemIndex}`);
    }
  }

  for (const [eventIndex, event] of (data.events ?? []).entries()) {
    for (const [callbackIndex, callback] of event.callbacks.entries()) {
      if (callback.type === "debug-log") {
        validateDebugLogArgs(
          callback.args,
          `/events/${eventIndex}/callbacks/${callbackIndex}`,
        );
        continue;
      }

      validateBindingRef(callback, `/events/${eventIndex}/callbacks/${callbackIndex}`);
    }
  }

  return errors;
};
