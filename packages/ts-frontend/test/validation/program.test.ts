import { describe, expect, it } from "vitest";

import { compileSevenPlayTs } from "@7play/ts-frontend";
import { CONFIG, MODELS, PREFABS, ROOT, TUTORIALS } from "@/lib/constants";
import { getDiagnosticSourceText } from "@test/diagnostics";

describe("validation/program", () => {
  it("should accept top level declarations", () => {
    const result = compileSevenPlayTs(
      `
        const ${CONFIG} = {};
        const ${MODELS} = {};
        const ${PREFABS} = {};
        const ${TUTORIALS}= [];
        const ${ROOT} = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should require root as top level declarations", () => {
    const result = compileSevenPlayTs(
      `
         const ${PREFABS} = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "Root entity is required. Declare it using const root = ...",
    );
  });

  it("should reject invalid top level declarations", () => {
    const result = compileSevenPlayTs(
      `
      const test = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      "test isn't allowed as a top level node. Allowed top level nodes are variable declarations with the following names: root, prefabs, sprites, sounds, tutorials, models, config.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "Root entity is required. Declare it using const root = ...",
    );
  });

  it("should reject top level imports", () => {
    const result = compileSevenPlayTs(
      `
      import {x} from "y";
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      "ImportDeclaration isn't supported at the top level. Use const variable declarations only.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "Root entity is required. Declare it using const root = ...",
    );
  });

  it("should reject unsupported top level statements", () => {
    const result = compileSevenPlayTs(
      `
      function boot() {}
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      "FunctionDeclaration isn't supported at the top level. Use const variable declarations only.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "Root entity is required. Declare it using const root = ...",
    );
  });

  it("should reject typed wrapper root object literals", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            score: 1
          }
        } satisfies Entity;
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root must be an object.");
  });

  it("should validate non-root object bucket shapes through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${CONFIG} = [];
        const ${MODELS} = {};
        const ${PREFABS} = {};
        const ${TUTORIALS}= [];
        const ${ROOT} = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(getDiagnosticSourceText(result.diagnostics[0])).toBe("config");
  });

  it("should reject invalid top level array initialization", () => {
    const result = compileSevenPlayTs(
      `
        const ${CONFIG} = {};
        const ${MODELS} = {};
        const ${PREFABS} = {};
        const ${TUTORIALS}= {};
        const ${ROOT} = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics.map((diagnostic) => diagnostic.messageText)).toContain(
      `${TUTORIALS} must be an array.`,
    );
  });

  it("should require const for top level declarations", () => {
    const result = compileSevenPlayTs(
      `
        let ${ROOT} = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("Top level declarations must use const.");
    expect(result.code).toBe("");
  });

  it("should collect multiple top level errors before aborting", () => {
    const result = compileSevenPlayTs(
      `
        let ${CONFIG} = [];
        const test = {};
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(4);
    expect(result.diagnostics.map((diagnostic) => diagnostic.messageText)).toEqual(
      expect.arrayContaining([
        "Top level declarations must use const.",
        "test isn't allowed as a top level node. Allowed top level nodes are variable declarations with the following names: root, prefabs, sprites, sounds, tutorials, models, config.",
        "Root entity is required. Declare it using const root = ...",
      ]),
    );
    expect(result.code).toBe("");
  });

  it("should support URL-like virtual file names during structural validation", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              moveBy(vec3(1, 0, 0));
            },
          },
        };
      `,
      {
        fileName: "inmemory://model/demo.playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });
});
