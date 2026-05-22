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
    expect(result.code).toContain(`const boardSurface = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `const boardSurface_state_objects = createObjectStoreComponent({ cells: true });`,
    );
    expect(result.code).toContain(`const cellIndexes = [0, 1, 2, 3, 4`);
    expect(result.code).toContain(`for (const cellIndex of cellIndexes) {`);
    expect(result.code).toContain(`const cell = cells[cellIndex];`);
    expect(result.code).toContain(`__setEntityUpdate(redProp, () => {`);
    expect(result.code).toContain(
      `dropZone_state.occupied[dropZone] && dropZone_state.propId[dropZone] === 0`,
    );
    expect(result.code).toContain(
      `const rack_state_objects = createObjectStoreComponent({ plates: true, activePlateByPropId: true });`,
    );
    expect(result.code).toContain(`const plates = rack_state_objects.plates[rack];`);
    expect(result.code).toContain(
      `const activePlateByPropId = rack_state_objects.activePlateByPropId[rack];`,
    );
    expect(result.code).toContain(
      `const activePlateIndex = activePlateByPropId[redProp_state.goal[redProp]];`,
    );
    expect(result.code).toContain(`if (activePlateIndex >= 0) {`);
    expect(result.code).toContain(
      `plates[0] = Object.assign({}, plates[0], { active: true, goal: dropZone_state.goal[dropZone], stock: dropZone_state.stock[dropZone], progress: 0, cooldown: 0.42, propId: dropZone_state.propId[dropZone] });`,
    );
    expect(result.code).not.toContain(`plate1_state.active[plate1]`);
    expect(result.code).not.toContain(`!redProp_state.scheduled[redProp]`);
    expect(result.code).not.toContain(`plates[0].progress === 0`);
    expect(result.code).toContain(`for (const padStop of conveyorPadStops) {`);
    expect(result.code).toContain(`const hits = __raycast({`);
    expect(result.code).toContain(`const hitIndex = firstHit.itemIndex;`);
    expect(result.code).not.toContain(`candidateCells`);
    expect(result.code).not.toContain(`.perimeter`);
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
