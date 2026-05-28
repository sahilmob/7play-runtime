import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/event", () => {
  it("should reject removed enter helper references", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onStart: {
            watch(self, world) {
              enter(tree, (self, world) => {});
            }
          },
          children: {
            tree: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(
      result.diagnostics.some((diagnostic) => String(diagnostic.messageText).includes("enter")),
    ).toBe(true);
  });

  it("should reject removed exit helper references", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onStart: {
            watch(self, world) {
              exit(tree, (self, world) => {});
            }
          },
          children: {
            tree: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(
      result.diagnostics.some((diagnostic) => String(diagnostic.messageText).includes("exit")),
    ).toBe(true);
  });

  it("should accept overlapChanges observation as the replacement model", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            tree: {}
          },
          onStart: {
            watch(self, world) {
              overlapChanges(tree).subscribe((change) => {
                if (change.added.length > 0) {
                  self.state.ready = true;
                }
              });
            }
          },
          state: {
            ready: false
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });
});
