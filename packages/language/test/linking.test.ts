import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { EmptyFileSystem, type LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { clearDocuments, parseHelper } from "langium/test";
import type { Program } from "@7play/language";
import { createSevenPlayServices, isProgram } from "@7play/language";

let services: ReturnType<typeof createSevenPlayServices>;
let parse: ReturnType<typeof parseHelper<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  services = createSevenPlayServices(EmptyFileSystem);
  parse = parseHelper<Program>(services.SevenPlay);

  // activate the following if your linking test requires elements from a built-in library, for example
  // await services.shared.workspace.WorkspaceManager.initializeWorkspace([]);
});

afterEach(async () => {
  return document && clearDocuments(services.shared, [document]);
});

describe("Linking tests", () => {
  test("links sprite component references", async () => {
    document = await parse(`
      entity {
        root;
        sprite hero;
      };
      sprite { hero; "hero.png"; };
        `);

    expect(
      checkDocumentValid(document) ||
        document.parseResult.value.root.components
          .map((component) =>
            "spriteRef" in component ? component.spriteRef.ref?.name : undefined,
          )
          .join("\n"),
    ).toBe("hero");
  });
});

function checkDocumentValid(document: LangiumDocument): string | undefined {
  return (
    (document.parseResult.parserErrors.length &&
      s`
        Parser errors:
          ${document.parseResult.parserErrors.map((e) => e.message).join("\n  ")}
    `) ||
    (document.parseResult.value === undefined && `ParseResult is 'undefined'.`) ||
    (!isProgram(document.parseResult.value) &&
      `Root AST object is a ${document.parseResult.value.$type}, expected a 'Program'.`) ||
    undefined
  );
}
