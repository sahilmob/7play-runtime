import type { LangiumDocument } from "langium";
import { it, describe, beforeAll, expect } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, normalizeBlankLines } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/index", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices());
  });

  it("should generate root", async () => {
    document = await parse(`
        entity {
            name root;
        };
        config {
            background "blue";
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(normalizeBlankLines(result)).toBe(
      normalizeBlankLines(
        `
import kaplay from "kaplay";

const root = kaplay({"background":"blue","global":false});
`.trim(),
      ),
    );
  });
});
