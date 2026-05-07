import T from "typebox";

import { Schema } from "../schema";

export type CompiledInput = T.Static<typeof Schema>;

export type SemanticValidationError = {
  instancePath: string;
  keyword: string;
  message: string;
  params: Record<string, unknown>;
  schemaPath: string;
};
