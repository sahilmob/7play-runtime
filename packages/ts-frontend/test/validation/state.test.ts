import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/state", () => {
  it("should reject non-object state", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.state must be an object literal.");
  });

  it("should reject non-primitive state values", () => {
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

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.state.score must be a string, number, or boolean literal.",
    );
  });

  it("should reject duplicate state names", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.state contains duplicate property "score".',
    );
  });
});
