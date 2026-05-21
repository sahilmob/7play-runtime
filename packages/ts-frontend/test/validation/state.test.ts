import { describe, expect, it } from "vitest";

import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/state", () => {
  it("should reject non-object state at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Type 'number' is not assignable to type 'StateMap'.",
    );
  });

  it("should ignore unknown state values at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            score: otherValue
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject duplicate state names at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            score: 1,
            score: 2
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "An object literal cannot have multiple properties with the same name.",
    );
  });
});
