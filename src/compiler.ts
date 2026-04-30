import T from "typebox";
import TBSchema, { ParseError } from "typebox/schema";

import { Schema } from "./schema";

const Right = T.Object({
  html: T.String(),
});

const Left = T.Unsafe<ParseError>(T.Object({}));

const CompiledSchema = TBSchema.Compile(Schema);

export const compile = (
  source: unknown,
): T.Static<typeof Right> | T.Static<typeof Left> => {
  try {
    const result = CompiledSchema.Parse(source);
    return { html: "" };
  } catch (e) {
    if (e instanceof ParseError) {
      return e;
    }

    throw e;
  }
};
