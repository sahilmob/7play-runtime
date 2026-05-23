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
    expect(result.code).toContain(`const cells = [];`);
    expect(result.code).toContain(`world.cells = cells;`);
    expect(result.code).toContain(`attachSpriteRender(__runtime);`);
    expect(result.code).toContain(
      `const cells_item_state = createStoreComponent({ goal: "f32" });`,
    );
    expect(result.code).toContain(
      `const cells_item_state_strings = createStoreComponent({ tint: "ui32" });`,
    );
    expect(result.code).toContain(`const __cellsPositions = range(35);`);
    expect(result.code).toContain(`const __mapped = (() => {`);
    expect(result.code).toContain(`const cellCol = __index % 7;`);
    expect(result.code).toContain(`const cellRow = (__index - cellCol) / 7;`);
    expect(result.code).toContain(`const cellGoal = ((cellCol - cellRow) + 4) % 4;`);
    expect(result.code).toContain(
      `pos: new Vector3(-2.1 + (cellCol * 0.72), 0.24, 2 + (cellRow * -0.72))`,
    );
    expect(result.code).toContain(`const __spriteUrls = {`);
    expect(result.code).toContain(`propSquare: "./pixelflow/props/prop-square.png"`);
    expect(result.code).toContain(`pixelRed: "./pixelflow/pixels/pixel-red.png"`);
    expect(result.code).toContain(`pixelYellow: "./pixelflow/pixels/pixel-yellow.png"`);
    expect(result.code).toContain(`pixelGreen: "./pixelflow/pixels/pixel-green.png"`);
    expect(result.code).toContain(`pixelBlue: "./pixelflow/pixels/pixel-blue.png"`);
    expect(result.code).toContain(
      `Sprite.source[__cellsItem] = __internRuntimeString(world, cells_item_state.goal[__cellsItem] === 0 ? __spriteUrls.pixelRed`,
    );
    expect(result.code).toContain(`tint: cellGoal === 0`);
    expect(result.code).not.toContain(`boardSurface_state_objects`);
    expect(result.code).toContain(`const props = [];`);
    expect(result.code).toContain(`world.props = props;`);
    expect(result.code).toContain(`const rackPads = [];`);
    expect(result.code).toContain(`world.rackPads = rackPads;`);
    expect(result.code).toContain(
      `const props_item_state = createStoreComponent({ overDropZone: "ui8", stock: "f32", goal: "f32", homeX: "f32", homeZ: "f32" });`,
    );
    expect(result.code).toContain(
      `const props_item_state_strings = createStoreComponent({ tint: "ui32" });`,
    );
    expect(result.code).toContain(`DragState.active[__propsItem] = false;`);
    expect(result.code).toContain(
      `Sprite.source[__propsItem] = __internRuntimeString(world, __spriteUrls.propSquare);`,
    );
    expect(result.code).toContain(`__setEntityUpdate(__propsItem, () => {`);
    expect(result.code).toContain(`dropZone_state.occupied[dropZone]`);
    expect(result.code).toContain(
      `dropZone_state.propId[dropZone] === props_item_state.goal[__propsItem]`,
    );
    expect(result.code).toContain(
      `const rack_state_objects = createObjectStoreComponent({ activePlateByPropId: true });`,
    );
    expect(result.code).toContain(
      `const activePlateByPropId = rack_state_objects.activePlateByPropId[rack];`,
    );
    expect(result.code).toContain(
      `const activePlateIndex = activePlateByPropId[props_item_state.goal[__propsItem]];`,
    );
    expect(result.code).toContain(`if (activePlateIndex >= 0) {`);
    expect(result.code).toContain(`const activePlate = world.plates[activePlateIndex].entity;`);
    expect(result.code).toContain(`const plateIndexes = range(3);`);
    expect(result.code).toContain(`for (const plateIndex of plateIndexes) {`);
    expect(result.code).toContain(
      `plates_item_state.active[world.plates[plateIndex].entity] = true;`,
    );
    expect(result.code).toContain(`plates_item_state.heading[world.plates[plateIndex].entity] =`);
    expect(result.code).not.toContain(`plate1_state.active[plate1]`);
    expect(result.code).not.toContain(`!redProp_state.scheduled[redProp]`);
    expect(result.code).not.toContain(`plates[0].progress === 0`);
    expect(result.code).toContain(`const propHeading = plates_item_state.heading[activePlate];`);
    expect(result.code).toContain(`const leftBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `Sprite.source[leftBelt] = __internRuntimeString(world, __spriteUrls.beltStripVertical);`,
    );
    expect(result.code).toContain(`const topBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const rightBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const hits = __raycast({`);
    expect(result.code).toContain(`const firstHit = hits[0];`);
    expect(result.code).toContain(`const hitIndex = firstHit.itemIndex;`);
    expect(result.code).toContain(
      `cells_item_state.goal[world.cells[hitIndex].entity] === plates_item_state.goal[__platesItem]`,
    );
    expect(result.code).toContain(`__queueDestroyEntity(world.cells[hitIndex].entity);`);
    expect(result.code).toContain(
      `props_item_state.stock[world.props[plates_item_state.propId[__platesItem]].entity] = plates_item_state.stock[__platesItem];`,
    );
    expect(result.code).not.toContain(`candidateCells`);
    expect(result.code).not.toContain(`.perimeter`);
    expect(result.code).not.toContain(`.alive`);
  });

  it("destroys depleted Pixel Flow props instead of hiding them off-board", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `props_item_state.stock[world.props[plates_item_state.propId[__platesItem]].entity] = 0;`,
    );
    expect(result.code).toContain(
      `__queueDestroyEntity(world.props[plates_item_state.propId[__platesItem]].entity);`,
    );
    expect(result.code).not.toContain(`Position.x[redProp] = -18;`);
  });

  it("renders Pixel Flow HUD counters for score, timer, and prop capacity", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const game_state = createStoreComponent({ score: "f32", timeLeft: "f32", tickCooldown: "f32" });`,
    );
    expect(result.code).toContain(`const propCounters = [];`);
    expect(result.code).toContain(`world.propCounters = propCounters;`);
    expect(result.code).toContain(`addComponent(world, Text, hudScore);`);
    expect(result.code).toContain(`addComponent(world, Text, hudTimer);`);
    expect(result.code).toContain(`addComponent(world, Follow, __propCountersItem);`);
    expect(result.code).toContain(
      `Follow.target[__propCountersItem] = world.props[propCounters_item_state.goal[__propCountersItem]].entity;`,
    );
    expect(result.code).toContain(
      `Text.text[hudScore] = __internRuntimeString(world, "SCORE: 0");`,
    );
    expect(result.code).toContain(
      `Text.text[hudTimer] = __internRuntimeString(world, "TIME: 45");`,
    );
    expect(result.code).toContain(
      `Text.text[__propCountersItem] = __internRuntimeString(world, "20");`,
    );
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

  it("uses raycast in a second template proof outside Pixel Flow", () => {
    const result = compileSevenPlayTs(demoTemplates.raycastLanePrototype.src, {
      backend: "threejs",
      fileName: "templates/raycastLanePrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const hits = __raycast({ origin: new Vector3(-2.2, 0.35, 0), direction: new Vector3(1, 0, 0) });`,
    );
    expect(result.code).toContain(`const firstHit = hits[0];`);
    expect(result.code).toContain(`__queueDestroyEntity(firstHit.target);`);
    expect(result.code).toContain(`const laneBase = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`__registerTouchStartHandler(laneBase, (__event) => {`);
    expect(result.code).toContain(`addComponent(world, Raycastable, __targetsItem);`);
  });
});
