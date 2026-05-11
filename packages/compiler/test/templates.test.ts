import { describe, expect, it } from "vitest";
import {
  createSevenPlayParser,
  formatDocumentDiagnostics,
  getDocumentErrorDiagnostics,
} from "@7play/language";
import templates from "@7play/templates/demo";
import { compile } from "@/index";

describe("compiler/templates", () => {
  const parser = createSevenPlayParser();

  for (const [templateId, template] of Object.entries(templates)) {
    it(`parses and compiles demo template: ${templateId}`, async () => {
      const document = await parser.parseProgram(template.src, {
        documentUri: `memory:///${templateId}.sp2`,
        validation: true,
      });

      if (document.parseResult.parserErrors.length > 0) {
        throw new Error(document.parseResult.parserErrors.map((error) => error.message).join("\n"));
      }

      const errorDiagnostics = getDocumentErrorDiagnostics(document);
      if (errorDiagnostics.length > 0) {
        throw new Error(formatDocumentDiagnostics(document));
      }

      const result = await compile(document.parseResult.value);
      expect(result.html).toContain("kaplay");
      expect(result.html).toContain('<script type="module">');
    });
  }
});
