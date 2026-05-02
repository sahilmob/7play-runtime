import Ajv, { type ErrorObject } from "ajv";
import addKeywords from "ajv-keywords";
import T from "typebox";

import { isValidBindingPath } from "./binding-ref";
import { Schema } from "./schema";

type CompiledInput = T.Static<typeof Schema>;

export type CompileIssue = {
  instancePath: string;
  message: string;
};

export type CompileFailure = {
  errors: CompileIssue[];
};

const toIssue = (error: ErrorObject): CompileIssue => {
  return {
    instancePath: error.instancePath,
    message: error.message ?? "Invalid input",
  };
};

const spriteReferencesExist = (
  _schema: boolean,
  data: CompiledInput,
): boolean => {
  const errors: ErrorObject[] = [];
  const spriteIds = new Set((data.sprites ?? []).map((sprite) => sprite.id));

  for (const [entityIndex, entity] of (data.entities ?? []).entries()) {
    for (const [componentIndex, component] of (entity.components ?? []).entries()) {
      if (component.type !== "sprite") {
        continue;
      }

      if (spriteIds.has(component.spriteId)) {
        continue;
      }

      errors.push({
        instancePath: `/entities/${entityIndex}/components/${componentIndex}/spriteId`,
        keyword: "spriteReferencesExist",
        message: `must reference an existing sprite id "${component.spriteId}"`,
        params: {
          spriteId: component.spriteId,
        },
        schemaPath: "#/spriteReferencesExist",
      });
    }
  }

  spriteReferencesExist.errors = errors;
  return errors.length === 0;
};

spriteReferencesExist.errors = [] as ErrorObject[];

const bindingReferencesExist = (
  _schema: boolean,
  data: CompiledInput,
): boolean => {
  const errors: ErrorObject[] = [];
  const entitiesById = new Map((data.entities ?? []).map((entity) => [entity.id, entity]));

  for (const [systemIndex, system] of (data.systems ?? []).entries()) {
    switch (system.type) {
      case "debug-log":
        for (const [argIndex, arg] of system.args.entries()) {
          if (typeof arg !== "object" || arg === null || arg.type !== "binding-ref") {
            continue;
          }

          const entity = entitiesById.get(arg.entityId);

          if (!entity) {
            errors.push({
              instancePath: `/systems/${systemIndex}/args/${argIndex}/entityId`,
              keyword: "bindingReferencesExist",
              message: `must reference an existing entity id "${arg.entityId}"`,
              params: {
                entityId: arg.entityId,
              },
              schemaPath: "#/bindingReferencesExist",
            });
            continue;
          }

          if (isValidBindingPath(entity.components, arg.path)) {
            continue;
          }

          errors.push({
            instancePath: `/systems/${systemIndex}/args/${argIndex}/path`,
            keyword: "bindingReferencesExist",
            message: `must reference a valid binding path on entity "${arg.entityId}"`,
            params: {
              entityId: arg.entityId,
              path: arg.path,
            },
            schemaPath: "#/bindingReferencesExist",
          });
        }
    }
  }

  bindingReferencesExist.errors = errors;
  return errors.length === 0;
};

bindingReferencesExist.errors = [] as ErrorObject[];

const ajv = new Ajv({
  allErrors: true,
  strict: false,
});

addKeywords(ajv, ["uniqueItemProperties"]);
ajv.addKeyword({
  keyword: "spriteReferencesExist",
  schemaType: "boolean",
  type: "object",
  errors: true,
  validate: spriteReferencesExist,
});
ajv.addKeyword({
  keyword: "bindingReferencesExist",
  schemaType: "boolean",
  type: "object",
  errors: true,
  validate: bindingReferencesExist,
});

const validateInputSchema = ajv.compile<CompiledInput>(Schema);

export const validateInput = (source: unknown): CompiledInput | CompileFailure => {
  if (validateInputSchema(source)) {
    return source;
  }

  return {
    errors: (validateInputSchema.errors ?? []).map(toIssue),
  };
};
