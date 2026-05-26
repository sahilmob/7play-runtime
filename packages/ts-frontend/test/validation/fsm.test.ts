import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/fsm", () => {
  it("rejects an initial state that is not declared", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          fsm: {
            initial: "missing",
            states: {
              idle: {}
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      `root.fsm.initial references unknown state "missing".`,
    );
  });

  it("rejects transition targets that are not declared states", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          fsm: {
            initial: "idle",
            states: {
              idle: {
                START: "moving"
              }
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      `root.fsm.states.idle.START references unknown state "moving".`,
    );
  });

  it("rejects lifecycle hooks keyed by undeclared states", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              moving(self, world) {}
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      `root.fsm.onEnter.moving references unknown state "moving".`,
    );
  });

  it("accepts declared initial state, transitions, and lifecycle hooks", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          fsm: {
            initial: "idle",
            states: {
              idle: {
                START: "moving"
              },
              moving: {
                STOP: "idle"
              }
            },
            onEnter: {
              moving(self, world) {}
            },
            onExit: {
              moving(self, world) {}
            },
            onUpdate: {
              moving(self, world) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(0);
  });
});
