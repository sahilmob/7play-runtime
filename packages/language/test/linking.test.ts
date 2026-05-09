import type { LangiumDocument } from "langium";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import {
  checkProgramDocument,
  clearLanguageDocuments,
  createLanguageTestServices,
  type LanguageServices,
} from "./test-utils.js";

let services: LanguageServices;
let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  ({ services, parse } = await createLanguageTestServices({
    validation: true,
  }));
});

afterEach(async () => {
  await clearLanguageDocuments(services, document);
});

describe("Linking tests", () => {
  test("links sprite component references", async () => {
    document = await parse(`
      entity {
        name root;
        components [sprite hero;];
      };
      sprites [hero "hero.png";];
    `);

    expect(
      checkProgramDocument(document) ||
        document.parseResult.value.root.components
          .map((component) => {
            return "spriteRef" in component ? component.spriteRef.ref?.name : undefined;
          })
          .join("\n"),
    ).toBe("hero");
  });
});
