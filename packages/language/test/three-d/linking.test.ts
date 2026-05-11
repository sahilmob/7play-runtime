import type { LangiumDocument } from "langium";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { isModelComponent, type Program3D } from "@7play/language";
import {
  checkProgramDocument,
  clearLanguageDocuments,
  createThreeDLanguageTestServices,
  type LanguageServices,
} from "@test/test-utils";

let services: LanguageServices;
let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

beforeAll(async () => {
  ({ services, parse } = await createThreeDLanguageTestServices({
    validation: true,
  }));
});

afterEach(async () => {
  await clearLanguageDocuments(services, document);
});

describe("three-d/linking", () => {
  test("links model component references", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        components [model crate;];
      };
    `);

    expect(
      checkProgramDocument(document) ||
        document.parseResult.value.root.components
          .map((component) => {
            return isModelComponent(component) ? component.model.ref?.name : undefined;
          })
          .join("\n"),
    ).toBe("crate");
  });
});
