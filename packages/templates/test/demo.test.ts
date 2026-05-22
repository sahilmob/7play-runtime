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
    }, 10000);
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

  it("destroys depleted Pixel Flow props instead of hiding them off-board", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__queueDestroyEntity(redProp);`);
    expect(result.code).toContain(`__queueDestroyEntity(greenProp);`);
    expect(result.code).not.toContain(
      `RuntimeFlags.visible[redProp] = redProp_state.stock[redProp] > 0 ? 1 : 0;`,
    );
    expect(result.code).not.toContain(`Position.x[redProp] = -18;`);
  });

  it("uses destroy for one-shot collectible removal instead of collectible flags", () => {
    const result = compileSevenPlayTs(demoTemplates.tapCollectPrototype.src, {
      backend: "threejs",
      fileName: "templates/tapCollectPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__queueDestroyEntity(collectible);`);
    expect(result.code).not.toContain(
      `const collectible_state = createStoreComponent({ collected:`,
    );
    expect(result.code).not.toContain(`RuntimeFlags.visible[collectible] = !collectible_state.`);
    expect(result.code).not.toContain(`if (!collectible_state.`);
  });
});
