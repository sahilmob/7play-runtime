import { describe, expect, it } from "vitest";

import demoTemplates from "@7play/templates/demo";
import { compileSevenPlayTs } from "@7play/ts-frontend";

describe("@7play/templates/demo", () => {
  for (const [templateId, template] of Object.entries(demoTemplates)) {
    it(`compiles ${templateId} without diagnostics`, () => {
      const result = compileSevenPlayTs(template.src, {
        backend: "threejs",
        fileName: `templates/${templateId}.playable.sp`,
      });

      expect(result.diagnostics).toHaveLength(0);
      expect(result.code).toContain(`createCoreRuntime`);
    });
  }

  it("reuses the same Pixel Flow prop entity across rack, drop zone, and belt ownership", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const dropZone = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).not.toContain(`__setEntityUpdate(dropZone, () => {`);
    expect(result.code).toContain(`__setEntityUpdate(redProp, () => {`);
    expect(result.code).toContain(
      `dropZone_state.occupied[dropZone] && dropZone_state.propId[dropZone] === 0`,
    );
    expect(result.code).toContain(
      `plate1_state.active[plate1] && plate1_state.propId[plate1] === 0`,
    );
    expect(result.code).not.toContain(`!redProp_state.scheduled[redProp]`);
  });
});
