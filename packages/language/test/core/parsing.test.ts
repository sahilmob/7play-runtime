import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { CoreDocument } from "@7play/language";
import { checkProgramDocument, createCoreLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<CoreDocument>>;
let document: LangiumDocument<CoreDocument> | undefined;

beforeAll(async () => {
  ({ parse } = await createCoreLanguageTestServices());
});

describe("core/parsing", () => {
  test("parse primitive core document", async () => {
    document = await parse(`
      (1 + 2)
      concat ["value: ", fixed ((10 / 4)) 2]
      !(1 == 2)
      space
      let count 1;
      set local count (local count + 1);
    `);

    expect(
      checkProgramDocument(document as unknown as LangiumDocument<any>) ||
        s`
          Scalar:
            ${document.parseResult.value.scalar.$type}
          String:
            ${document.parseResult.value.text.$type}
          Boolean:
            ${document.parseResult.value.truthy.$type}
          Key:
            ${document.parseResult.value.key}
          Systems:
            ${document.parseResult.value.systems.map((system) => system.$type).join("\n  ")}
        `,
    ).toBe(s`
      Scalar:
        AddScalarExpr
      String:
        ConcatStringExpr
      Boolean:
        NotBooleanExpr
      Key:
        space
      Systems:
        LetSystem
          SetSystem
    `);
  });
});
