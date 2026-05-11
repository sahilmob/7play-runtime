import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import {
  checkProgramDocument,
  createThreeDLanguageTestServices,
  formatDiagnostics,
} from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

beforeAll(async () => {
  ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
});

describe("three-d/validating", () => {
  test("reject duplicate model names", async () => {
    document = await parse(`
      models [crate "crate.glb", crate "crate-2.glb"];
      entity {
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate model name: crate
      `),
    );
  });

  test("reject child entity named root", async () => {
    document = await parse(`
      entity {
        children [
          {
            name root;
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        'root' is reserved for the implicit program root entity.
      `),
    );
  });
});
