import { describe, expect, it } from "vitest";

import demoTemplates from "../src/demo";
import { compileSevenPlayTs } from "../../ts-frontend/dist/index.mjs";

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
    expect(result.code).toContain(`const boardSurface = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const cells = [];`);
    expect(result.code).toContain(`world.cells = cells;`);
    expect(result.code).toContain(`attachSpriteRender(__runtime);`);
    expect(result.code).toContain(
      `const cells_item_component_cellData = createStoreComponent({ goal: "f32" });`,
    );
    expect(result.code).toContain(
      `const cells_item_component_cellData_strings = createStoreComponent({ tint: "ui32" });`,
    );
    expect(result.code).toContain(
      `const __cellsPositions = gridPositions({ origin: new Vector3(-2.09, 1.98, 0), cols: 12, rows: 8, step: new Vector3(0.38, -0.38, 0) });`,
    );
    expect(result.code).toContain(`const __mapped = (() => {`);
    expect(result.code).toContain(`const cellCol = __index % 12;`);
    expect(result.code).toContain(`const cellRow = (__index - cellCol) / 12;`);
    expect(result.code).toContain(`const cellGoal = (((cellCol - cellRow) % 4) + 4) % 4;`);
    expect(result.code).toContain(`pos: new Vector3(__item.x, __item.y, 0.24)`);
    expect(result.code).toContain(`const __spriteUrls = {`);
    expect(result.code).toContain(`propSquare: "./pixelflow/props/prop-square.png"`);
    expect(result.code).toContain(`pixelRed: "./pixelflow/pixels/pixel-red.png"`);
    expect(result.code).toContain(`pixelYellow: "./pixelflow/pixels/pixel-yellow.png"`);
    expect(result.code).toContain(`pixelGreen: "./pixelflow/pixels/pixel-green.png"`);
    expect(result.code).toContain(`pixelBlue: "./pixelflow/pixels/pixel-blue.png"`);
    expect(result.code).toContain(
      `Sprite.source[__cellsItem] = __internRuntimeString(world, cells_item_component_cellData.goal[__cellsItem] === 0 ? __spriteUrls.pixelRed`,
    );
    expect(result.code).toContain(`tint: cellGoal === 0`);
    expect(result.code).not.toContain(`boardSurface_state_objects`);
    expect(result.code).toContain(`const props = [];`);
    expect(result.code).toContain(`world.props = props;`);
    expect(result.code).toContain(`const rackPads = [];`);
    expect(result.code).toContain(`world.rackPads = rackPads;`);
    expect(result.code).toContain(
      `const props_item_state = createStoreComponent({ stock: "f32", beltSegment: "f32" });`,
    );
    expect(result.code).toContain(
      `const props_item_component_propData = createStoreComponent({ goal: "f32", homeX: "f32", homeY: "f32" });`,
    );
    expect(result.code).toContain(
      `const props_item_component_propData_strings = createStoreComponent({ tint: "ui32" });`,
    );
    expect(result.code).toContain(`addComponent(world, DragState, __propsItem);`);
    expect(result.code).toContain(
      `__attachEntityStateMachine(__propsItem, __registerStateMachine({`,
    );
    expect(result.code).toContain(
      `Sprite.source[__propsItem] = __internRuntimeString(world, props_item_component_propData.goal[__propsItem] === 0 ? __spriteUrls.propSquareRed : props_item_component_propData.goal[__propsItem] === 1 ? __spriteUrls.propSquareGreen : props_item_component_propData.goal[__propsItem] === 2 ? __spriteUrls.propSquareBlue : __spriteUrls.propSquareYellow);`,
    );
    expect(result.code).toContain(`__setEntityUpdate(__propsItem, () => {`);
    expect(result.code).toContain(
      `const __isOverlapping = (entity, target) => !!world.spatial.entitiesOverlap?.(entity, target);`,
    );
    expect(result.code).toContain(
      `const dropZone_state = createStoreComponent({ propId: "f32" });`,
    );
    expect(result.code).toContain(`if (__matchesState(__propsItem, "inDropZone")) {`);
    expect(result.code).not.toContain(`const props_item_fsm_context_state = createStoreComponent(`);
    expect(result.code).toContain(
      `__filterSource(__destroyedSource(world.cells), (event) => (event.destroyerId === __propsItem) && (event.target.components.cellData.goal === props_item_component_propData.goal[__propsItem]))`,
    );
    expect(result.code).toContain(`destroyerId`);
    expect(result.code).toContain(`__createSoundController("collect", { volume: 0.35 });`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: rack }, __filterSource(__combineLatest([`,
    );
    expect(result.code).toContain(
      `__currentStateSource(__resolveRuntimeObjectEntity(world.dropZone))`,
    );
    expect(result.code).toContain(
      `__stateSource("dropZone_state", "propId", __resolveRuntimeObjectEntity(world.dropZone), undefined)`,
    );
    expect(result.code).toContain(
      `(dispatchReady) => ((dispatchReady[0] === "occupied") && (dispatchReady[2] >= 0)) && (dispatchReady[1].length > 0)`,
    );
    expect(result.code).toContain(`const queuedPropId = `);
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[0]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[1]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[2]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(`"DISPATCH_TO_BELT"`);
    expect(result.code).not.toContain(`__sendState(rack, "QUEUE_READY");`);
    expect(result.code).not.toContain(`__sendState(rack, "DISPATCHED");`);
    expect(result.code).toContain(
      `__attachEntityStateMachine(__platesItem, __registerStateMachine({ initial: "parked", states: { parked: { LOAD: "running" }, running: { COMPLETE: "parked", DEPLETE: "parked" } } }), __platesFsmContext);`,
    );
    expect(result.code).not.toContain(`plate1_state.active[plate1]`);
    expect(result.code).not.toContain(`!redProp_state.scheduled[redProp]`);
    expect(result.code).not.toContain(`plates_item_state.progress`);
    expect(result.code).not.toContain(`plates_item_state.cooldown`);
    expect(result.code).not.toContain(`plates_item_state.heading`);
    expect(result.code).toContain(`const leftBelt = [];`);
    expect(result.code).toContain(`world.leftBelt = leftBelt;`);
    expect(result.code).toContain(`const rackShelf = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `const dropZoneFrame = __createRuntimeEntity(new Group(), root);`,
    );
    expect(result.code).toContain(`__renderTemplate_prefab_leftBeltTile = (`);
    expect(result.code).toContain(
      `SpriteSequence.sources[____renderTemplate_prefab_leftBeltTileRoot] = ["./pixelflow/belt/vertical_to_down_01.png", "./pixelflow/belt/vertical_to_down_02.png", "./pixelflow/belt/vertical_to_down_03.png", "./pixelflow/belt/vertical_to_down_04.png"];`,
    );
    expect(result.code).toContain(`const topBelt = [];`);
    expect(result.code).toContain(`world.topBelt = topBelt;`);
    expect(result.code).toContain(`__renderTemplate_prefab_topBeltTile = (`);
    expect(result.code).toContain(
      `SpriteSequence.sources[____renderTemplate_prefab_topBeltTileRoot] = ["./pixelflow/belt/horizontal_to_left_01.png", "./pixelflow/belt/horizontal_to_left_02.png", "./pixelflow/belt/horizontal_to_left_03.png", "./pixelflow/belt/horizontal_to_left_04.png"];`,
    );
    expect(result.code).toContain(`const rightBelt = [];`);
    expect(result.code).toContain(`world.rightBelt = rightBelt;`);
    expect(result.code).toContain(`__renderTemplate_prefab_rightBeltTile = (`);
    expect(result.code).toContain(
      `SpriteSequence.sources[____renderTemplate_prefab_rightBeltTileRoot] = ["./pixelflow/belt/vertical_to_up.png", "./pixelflow/belt/vertical_to_up_01.png", "./pixelflow/belt/vertical_to_up_02.png", "./pixelflow/belt/vertical_to_up_03.png", "./pixelflow/belt/vertical_to_up_04.png"];`,
    );
    expect(result.code).toContain(
      `SpriteSequence.sources[rightBeltCorner] = ["./pixelflow/belt/corner_inner_bottom_right_01.png", "./pixelflow/belt/corner_inner_bottom_right_02.png", "./pixelflow/belt/corner_inner_bottom_right_03.png", "./pixelflow/belt/corner_inner_bottom_right_04.png"];`,
    );
    expect(result.code).toContain(
      `SpriteSequence.sources[leftBeltCorner] = ["./pixelflow/belt/corner_inner_top_left_01.png", "./pixelflow/belt/corner_inner_top_left_02.png", "./pixelflow/belt/corner_inner_top_left_03.png", "./pixelflow/belt/corner_inner_top_left_04.png"];`,
    );
    expect(result.code).toContain(
      `const movement = __shareLatestSource(__concatMapSource(__fromSource(beltSegments),`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: __platesItem, state: "running" }, movement,`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: __platesItem, state: "running" }, __filterSource(__mapSource(__filterSource(__mapSource(__combineLatest([__frameSource(), movement]), (parts) => parts[1]),`,
    );
    expect(result.code).toContain(
      `__readRuntimeObjectStore(world.props[plates_item_state.propId[__platesItem]], "state", "stock", 0) <= 0`,
    );
    expect(result.code).not.toContain(`__pipeFrom(`);
    expect(result.code).toContain(
      `(candidate) => (!!candidate.hit && (candidate.hit.itemIndex >= 0))`,
    );
    expect(result.code).toContain(
      `world.cells[candidate.hit.itemIndex].components.cellData.goal === world.props[plates_item_state.propId[__platesItem]].components.propData.goal`,
    );
    expect(result.code).not.toContain(`plate-shot-inflight`);
    expect(result.code).toContain(`const __renderTemplate_prefab_shotTracer = (`);
    expect(result.code).toContain(`____renderTemplate_prefab_shotTracerRoot_state.startX`);
    expect(result.code).toContain(`____renderTemplate_prefab_shotTracerRoot_state.targetItemIndex`);
    expect(result.code).toContain(`____renderTemplate_prefab_shotTracerRoot_state.destroyerPropId`);
    expect(result.code).toContain(`__tweenSource({ duration: 75, ease: "linear" })`);
    expect(result.code).toContain(`__moveEntityTo(____renderTemplate_prefab_shotTracerRoot,`);
    expect(result.code).toContain(`__createSoundController("collect", { volume: 0.35 });`);
    expect(result.code).toContain(
      `__queueDestroyEntity(____renderTemplate_prefab_shotTracerRoot);`,
    );
    expect(result.code).toContain(
      `__queueDestroyEntity(__resolveRuntimeObjectEntity(world.cells[____renderTemplate_prefab_shotTracerRoot_state.targetItemIndex`,
    );
    expect(result.code).toContain(
      `[____renderTemplate_prefab_shotTracerRoot]]), { destroyerId: __resolveRuntimeObjectEntity(world.props[____renderTemplate_prefab_shotTracerRoot_state.destroyerPropId[____renderTemplate_prefab_shotTracerRoot]]) });`,
    );
    expect(result.code).not.toContain(`CONSUME_STOCK`);
    expect(result.code).toContain(`__transitionState(__platesItem, "COMPLETE");`);
    expect(result.code).toContain(`__transitionState(__platesItem, "DEPLETE");`);
    expect(result.code).toContain(`__transitionState(__propsItem, "RETURN_HOME");`);
    expect(result.code).toContain(`durationMs: 2791`);
    expect(result.code).toContain(`durationMs: 4312`);
    expect(result.code).not.toContain(`candidateCells`);
    expect(result.code).not.toContain(`.perimeter`);
    expect(result.code).not.toContain(`.alive`);
    expect(result.code).not.toContain(`[yellow-left]`);
  });

  it("keeps the Pixel Flow layout on the intended side and traversal order", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`new Vector3(3.70859375, -1.6, 0.2)`);
    expect(result.code).toContain(`new Vector3(-3.70859375, 3.1695312500000004, 0.2)`);
    expect(result.code).toContain(`direction: new Vector3(-1, 0, 0)`);
    expect(result.code).toContain(`direction: new Vector3(0, -1, 0)`);
    expect(result.code).toContain(`direction: new Vector3(1, 0, 0)`);
    expect(result.code).toContain(`excludeClaimedIn: "projectile-impact"`);
    expect(result.code).toContain(`const parkedX = -4.15;`);
    expect(result.code).not.toContain(`const parkedX = 4.15;`);
  });

  it("destroys depleted Pixel Flow props instead of hiding them off-board", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`if (__transition.to === "depleted") {`);
    expect(result.code).toContain(`__queueDestroyEntity(__propsItem);`);
    expect(result.code).not.toContain(`Position.x[redProp] = -18;`);
  });

  it("renders Pixel Flow HUD counters for score, timer, and prop capacity", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const game_state = createStoreComponent({ score: "f32", timeLeft: "f32" });`,
    );
    expect(result.code).toContain(`__intervalSource(1000)`);
    expect(result.code).toContain(`addComponent(world, Text, hudScore);`);
    expect(result.code).toContain(`addComponent(world, Text, hudTimer);`);
    expect(result.code).toContain(
      `const __propsItem_counter = __createRuntimeEntity(new Group(), __propsItem);`,
    );
    expect(result.code).toContain(
      `const ____propsItem_counterRef = { entity: __propsItem_counter, parent: __propsRef, state: {}, components: {}, fsm: { context: ____propsItem_counterFsmContext } };`,
    );
    expect(result.code).toContain(`addComponent(world, Follow, __propsItem_counter);`);
    expect(result.code).toContain(
      `Follow.target[__propsItem_counter] = __resolveRuntimeObjectEntity(____propsItem_counterRef.parent);`,
    );
    expect(result.code).toContain(
      `Text.text[__propsItem_counter] = __internRuntimeString(world, String(__readRuntimeObjectStore(____propsItem_counterRef.parent, "state", "stock", undefined)));`,
    );
    expect(result.code).toContain(
      `Text.text[hudScore] = __internRuntimeString(world, "SCORE: 0");`,
    );
    expect(result.code).toContain(
      `Text.text[hudTimer] = __internRuntimeString(world, "TIME: 45");`,
    );
    expect(result.code).toContain(
      `Text.text[__propsItem_counter] = __internRuntimeString(world, "20");`,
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
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: laneBase }, __fromEventSource("pointerdown"), (__observed`,
    );
    expect(result.code).toContain(`addComponent(world, Raycastable, __targetsItem);`);
  });

  it("uses side2d sprite alignment defaults and explicit overrides in a second proof", () => {
    const result = compileSevenPlayTs(demoTemplates.sideSpritePrototype.src, {
      backend: "threejs",
      fileName: "templates/sideSpritePrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "#0f1320", space: "side2d" });`,
    );
    expect(result.code).toContain(`const wallSprite = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Sprite.align[wallSprite] = -1;`);
    expect(result.code).toContain(`const floorSprite = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `Sprite.align[floorSprite] = (("ground") === "ground" ? 0 : (("ground") === "vertical" ? 1 : -1));`,
    );
  });

  it("uses board2d with +x right, +y up, and z as depth", () => {
    const result = compileSevenPlayTs(demoTemplates.boardAxisPrototype.src, {
      backend: "threejs",
      fileName: "templates/boardAxisPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "#0f1320", space: "board2d" });`,
    );
    expect(result.code).toContain(`const leftMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.x[leftMarker] = -4;`);
    expect(result.code).toContain(`Position.y[leftMarker] = 0;`);
    expect(result.code).toContain(`Position.z[leftMarker] = 0;`);
    expect(result.code).toContain(`const rightMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.x[rightMarker] = 4;`);
    expect(result.code).toContain(`Position.y[rightMarker] = 0;`);
    expect(result.code).toContain(`Position.z[rightMarker] = 0;`);
    expect(result.code).toContain(`const bottomMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.x[bottomMarker] = 0;`);
    expect(result.code).toContain(`Position.y[bottomMarker] = -3;`);
    expect(result.code).toContain(`Position.z[bottomMarker] = 0;`);
    expect(result.code).toContain(`const topMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.x[topMarker] = 0;`);
    expect(result.code).toContain(`Position.y[topMarker] = 3;`);
    expect(result.code).toContain(`Position.z[topMarker] = 0;`);
    expect(result.code).toContain(`const backMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.z[backMarker] = 0.1;`);
    expect(result.code).toContain(`const frontMarker = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`Position.z[frontMarker] = 0.4;`);
  });
});
