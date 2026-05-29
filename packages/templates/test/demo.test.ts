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
    expect(result.code).toContain(`const cellGoal = ((cellCol - cellRow) + 4) % 4;`);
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
      `const props_item_state = createStoreComponent({ stock: "f32" });`,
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
      `Sprite.source[__propsItem] = __internRuntimeString(world, __spriteUrls.propSquare);`,
    );
    expect(result.code).toContain(`addComponent(world, PathFollow, __propsItem);`);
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
      `__querySource(() => __query(world.plates, (plate) => !__pathActive(__resolveRuntimeObjectEntity(plate)) && (__readRuntimeObjectStore(plate, "state", "propId", 0) < 0)))`,
    );
    expect(result.code).toContain(
      `__stateSource("dropZone_state", "propId", __resolveRuntimeObjectEntity(world.dropZone), undefined)`,
    );
    expect(result.code).toContain(
      `(dispatchReady) => ((dispatchReady[0] === "occupied") && (dispatchReady[2] >= 0)) && (dispatchReady[1].length > 0)`,
    );
    expect(result.code).toContain(`const queuedPropId = `);
    expect(result.code).toContain(
      `if (!__pathActive(__resolveRuntimeObjectEntity(world.plates[0])) && (__readRuntimeObjectStore(world.plates[0], "state", "propId", 0) < 0)) {`,
    );
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[0]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[1]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.plates[2]), "LOAD", { nextPropId: queuedPropId });`,
    );
    expect(result.code).toContain(`if (__transition.to === "onBelt") {`);
    expect(result.code).toContain(`__startPath(__propsItem);`);
    expect(result.code).toContain(`"DISPATCH_TO_BELT"`);
    expect(result.code).not.toContain(`__sendState(rack, "QUEUE_READY");`);
    expect(result.code).not.toContain(`__sendState(rack, "DISPATCHED");`);
    expect(result.code).toContain(`addComponent(world, PathFollow, __platesItem);`);
    expect(result.code).toContain(
      `__attachEntityStateMachine(__platesItem, __registerStateMachine({ initial: "parked", states: { parked: { LOAD: "carrying" }, carrying: { COMPLETE: "parked", DEPLETE: "parked" } } }), __platesFsmContext);`,
    );
    expect(result.code).not.toContain(`plate1_state.active[plate1]`);
    expect(result.code).not.toContain(`!redProp_state.scheduled[redProp]`);
    expect(result.code).not.toContain(`plates_item_state.progress`);
    expect(result.code).not.toContain(`plates_item_state.cooldown`);
    expect(result.code).not.toContain(`plates_item_state.heading`);
    expect(result.code).toContain(`const leftBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const rackShelf = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `const dropZoneFrame = __createRuntimeEntity(new Group(), root);`,
    );
    expect(result.code).toContain(
      `Sprite.source[leftBelt] = __internRuntimeString(world, __spriteUrls.beltStripVertical);`,
    );
    expect(result.code).toContain(`const topBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const rightBelt = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `__registerRuntimePath([new Vector3(3.8, -1.6, 0), new Vector3(3.8, -0.88, 0)`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: __platesItem, state: "carrying" }, __filterSource(__mapSource(__filterSource(__intervalSource(90),`,
    );
    expect(result.code).toContain(
      `__raycast({ origin: new Vector3(__pathPosition(__platesItem).x, __pathPosition(__platesItem).y, __pathPosition(__platesItem).z), direction: __pathSegment(__platesItem) <= 6 ? new Vector3(-1, 0, 0) : __pathSegment(__platesItem) <= 17 ? new Vector3(0, -1, 0) : new Vector3(1, 0, 0), filters: { excludeClaimedIn: "projectile-impact" } })[0]`,
    );
    expect(result.code).toContain(`__pathActive(__platesItem)`);
    expect(result.code).toContain(
      `__readRuntimeObjectStore(world.props[plates_item_state.propId[__platesItem]], "state", "stock", 0) <= 0`,
    );
    expect(result.code).not.toContain(`__pipeFrom(`);
    expect(result.code).toContain(`(hit) => (!!hit && (hit.itemIndex >= 0))`);
    expect(result.code).toContain(
      `world.cells[hit.itemIndex].components.cellData.goal === world.props[plates_item_state.propId[__platesItem]].components.propData.goal`,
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
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.props[plates_item_state.propId[__platesItem]]), "RETURN_HOME");`,
    );
    expect(result.code).toContain(`__transitionState(__platesItem, "COMPLETE");`);
    expect(result.code).toContain(`__transitionState(__platesItem, "DEPLETE");`);
    expect(result.code).not.toContain(
      `__stopPath(__resolveRuntimeObjectEntity(world.props[plates_item_state.propId[__platesItem]]));`,
    );
    expect(result.code).not.toContain(`candidateCells`);
    expect(result.code).not.toContain(`.perimeter`);
    expect(result.code).not.toContain(`.alive`);
  });

  it("keeps the Pixel Flow layout on the intended side and traversal order", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__registerRuntimePath([new Vector3(3.8, -1.6, 0), new Vector3(3.8, -0.88, 0)`,
    );
    expect(result.code).toContain(`new Vector3(-3.8, -1.6, 0)]);`);
    expect(result.code).toContain(`__pathSegment(__platesItem) <= 6 ? new Vector3(-1, 0, 0)`);
    expect(result.code).toContain(`__pathSegment(__platesItem) <= 17 ? new Vector3(0, -1, 0)`);
    expect(result.code).toContain(
      `: new Vector3(1, 0, 0), filters: { excludeClaimedIn: "projectile-impact" } })[0]`,
    );
    expect(result.code).toContain(`const parkedX = -4.15;`);
    expect(result.code).not.toContain(`const parkedX = 4.15;`);
  });

  it("destroys depleted Pixel Flow props instead of hiding them off-board", () => {
    const result = compileSevenPlayTs(demoTemplates.pixelFlowPrototype.src, {
      backend: "threejs",
      fileName: "templates/pixelFlowPrototype.playable.sp",
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__sendState(__resolveRuntimeObjectEntity(world.props[plates_item_state.propId[__platesItem]]), "DEPLETE");`,
    );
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
