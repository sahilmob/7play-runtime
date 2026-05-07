import Ajv, { type ErrorObject } from "ajv";
import addKeywords from "ajv-keywords";

import { System } from "@7play/types/schema/systems";
import { BooleanExpr, ScalarExpr, StringExpr, Vec2Expr } from "@7play/types/schema/types";
import { validateBindingReferences } from "./validate-binding-references";
import { validateEntityIds } from "./validate-entity-ids";
import { validateSpriteReferences } from "./validate-sprite-references";
import type { CompiledInput, SemanticValidationError } from "./validation-types";
import { Schema } from "@7play/types/schema";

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

const toErrorObject = (error: SemanticValidationError): ErrorObject => {
  return {
    instancePath: error.instancePath,
    keyword: error.keyword,
    message: error.message,
    params: error.params,
    schemaPath: error.schemaPath,
  };
};

const createSemanticKeywordValidator = (
  validate: (data: CompiledInput) => SemanticValidationError[],
) => {
  const validator = (_schema: boolean, data: CompiledInput): boolean => {
    const errors = validate(data).map(toErrorObject);
    validator.errors = errors;
    return errors.length === 0;
  };

  validator.errors = [] as ErrorObject[];
  return validator;
};

const spriteReferencesExist = createSemanticKeywordValidator(validateSpriteReferences);
const entityIdsUnique = createSemanticKeywordValidator(validateEntityIds);
const bindingReferencesExist = createSemanticKeywordValidator(validateBindingReferences);

const ajv = new Ajv({
  allErrors: true,
  strict: false,
});

addKeywords(ajv, ["uniqueItemProperties"]);
ajv.addSchema(ScalarExpr);
ajv.addSchema(BooleanExpr);
ajv.addSchema(StringExpr);
ajv.addSchema(Vec2Expr);
ajv.addSchema(System);
ajv.addKeyword({
  keyword: "spriteReferencesExist",
  schemaType: "boolean",
  type: "object",
  errors: true,
  validate: spriteReferencesExist,
});
ajv.addKeyword({
  keyword: "entityIdsUnique",
  schemaType: "boolean",
  type: "object",
  errors: true,
  validate: entityIdsUnique,
});
ajv.addKeyword({
  keyword: "bindingReferencesExist",
  schemaType: "boolean",
  type: "object",
  errors: true,
  validate: bindingReferencesExist,
});

const validateInputSchema = ajv.compile<CompiledInput>(Schema);

export function validateInput(source: CompiledInput): CompiledInput | CompileFailure;
export function validateInput(source: unknown): CompiledInput | CompileFailure;
export function validateInput(source: unknown): CompiledInput | CompileFailure {
  if (validateInputSchema(source)) {
    return source;
  }

  return {
    errors: (validateInputSchema.errors ?? []).map(toIssue),
  };
}
