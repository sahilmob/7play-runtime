import { describe, expect, it } from "vitest";

import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/enitity", () => {
  it("should reject unsupported entity keys at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          test: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("'test' does not exist");
  });

  it("should reject non-object child entities at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: 123
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Type 'number' is not assignable to type 'CollectionDescriptor | Entity'",
    );
  });

  it("should reject nested structural component declaration errors", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            tile() {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("'tile' does not exist");
  });

  it("should reject reserved root child names", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            root: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "'root' is reserved for the implicit program root entity and cannot be used as a child name.",
    );
  });

  it("should reject unsupported child entity keys at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {
              test: 123
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("'test' does not exist");
  });
});
