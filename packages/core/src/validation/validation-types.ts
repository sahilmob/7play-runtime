import T from "typebox";

import { Schema } from "@7play/types/schema";

export type CompiledInput = T.Static<typeof Schema>;

export type SemanticValidationError = {
  instancePath: string;
  keyword: string;
  message: string;
  params: Record<string, unknown>;
  schemaPath: string;
};
