import Ajv, { type ErrorObject } from "ajv";
import addKeywords from "ajv-keywords";
import T from "typebox";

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

const validateInputSchema = ajv.compile<CompiledInput>(Schema);

export const validateInput = (source: unknown): CompiledInput | CompileFailure => {
  if (validateInputSchema(source)) {
    return source;
  }

  return {
    errors: (validateInputSchema.errors ?? []).map(toIssue),
  };
};
