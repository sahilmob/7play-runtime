import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, it } from "vitest";
import type { Program3D } from "@7play/language";
import { generate } from "@/generation/index";
import { createThreeDLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;

describe("language/generation/threejs", () => {
  beforeAll(async () => {
    ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
  });

  it("should generate a representative three + bitecs spike program", async () => {
    const document = await parse(`
      models [orb "./orb.glb", zone "./zone.glb"];
      sounds [collect "./collect.mp3", hum "./hum.mp3"];
      entity {
        systems [
          ambience soundController hum loop volume 0.25;
        ];
        children [{
          name runner;
          state [
            boolean scored false;
            scalar taps 0;
          ];
          components [
            model orb;
            pos vec3(0, 0, 0);
            rotate vec3(0, 0, 0);
            visible !state.scored;
          ];
          events [
            tap touchStart {
              if !state.scored {
                set state.scored true;
                set state.taps (state.taps + 1);
                playSoundOnce collect volume 1;
              };
            };
            tick update {
              if overlaps(runner, targetZone) {
                entity targetZone.destroy();
              };
              if time > 2 {
                moveBy vec3(0, 0.1, 0);
              };
            };
          ];
        };{
          name targetZone;
          components [
            model zone;
            pos vec3(0, 0, 0);
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { addRuntimeComponent as addComponent } from "@7play/three-runtime/runtime/bitecs";`,
    );
    expect(result).toContain(
      `import { createStoreComponent } from "@7play/three-runtime/runtime/component-store";`,
    );
    expect(result).toContain(`import { Euler, Group, Vector3 } from "three";`);
    expect(result).toContain(
      `import { createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, destroyRuntimeEntity as __destroyRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper } from "@7play/three-runtime/runtime/core";`,
    );
    expect(result).toContain(
      `import { addFrameSystem as __addFrameSystemHelper, runRuntimeEntityUpdate as __runRuntimeEntityUpdateHelper, setRuntimeEntityUpdate as __setRuntimeEntityUpdateHelper } from "@7play/three-runtime/runtime/systems";`,
    );
    expect(result).toContain(
      `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
    );
    expect(result).toContain(
      `import { ModelRef, modelRefLabels } from "@7play/three-runtime/runtime/components/render";`,
    );
    expect(result).toContain(`import { attachSound } from "@7play/three-runtime/runtime/sound";`);
    expect(result).toContain(`import { attachTouch } from "@7play/three-runtime/runtime/touch";`);
    expect(result).toContain(
      `import { attachOverlap } from "@7play/three-runtime/runtime/overlap";`,
    );
    expect(result).toContain(`const __modelUrls = {`);
    expect(result).toContain(`orb: "./orb.glb"`);
    expect(result).toContain(`collect: "./collect.mp3"`);
    expect(result).toContain(
      `const __runtime = createCoreRuntime({ background: "black", view: "default" });`,
    );
    expect(result).toContain(`attachModelAssets(__runtime);`);
    expect(result).toContain(`attachSound(__runtime);`);
    expect(result).toContain(`attachTouch(__runtime);`);
    expect(result).toContain(`attachOverlap(__runtime);`);
    expect(result).toContain(`const {`);
    expect(result).toContain(`  world,`);
    expect(result).toContain(
      `import { Position, Rotation, RuntimeFlags, Scale, Transform, Updatable } from "@7play/three-runtime/runtime/components/core";`,
    );
    expect(result).toContain(
      `import { CameraBounds, CameraFollow } from "@7play/three-runtime/runtime/components/camera";`,
    );
    expect(result).toContain(
      `import { Touchable, TouchState, registerTouchBlock as __registerTouchBlockHelper, registerTouchStartHandler as __registerTouchStartHandlerHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __createRuntimeEntity = (object, parentEntity) => __createRuntimeEntityHelper(__runtime, object, parentEntity);`,
    );
    expect(result).toContain(
      `const __destroyEntity = (entity) => __destroyRuntimeEntityHelper(__runtime, entity);`,
    );
    expect(result).toContain(`const __cameraEntity = __getPrimaryCameraEntityHelper(__runtime);`);
    expect(result).toContain(
      `const __addFrameSystem = (system) => __addFrameSystemHelper(__runtime, system);`,
    );
    expect(result).toContain(
      `const __setEntityUpdate = (entity, handler) => __setRuntimeEntityUpdateHelper(__runtime, entity, handler);`,
    );
    expect(result).toContain(
      `const __runEntityUpdateSystem = (entity) => __runRuntimeEntityUpdateHelper(__runtime, entity);`,
    );
    expect(result).toContain(
      `const __registerTouchStartHandler = (entity, handler) => __registerTouchStartHandlerHelper(world, entity, handler);`,
    );
    expect(result).toContain(
      `const __registerTouchBlock = (entity, blockStore, blockIndex) => __registerTouchBlockHelper(world, entity, blockStore, blockIndex);`,
    );
    expect(result).toContain(`await __loadModelAssets(__modelUrls);`);
    expect(result).toContain(`await __loadSoundAssets(__soundUrls);`);
    expect(result).toContain(`const root = __createRuntimeEntity(new Group());`);
    expect(result).toContain(`const runner = __createRuntimeEntity(new Group(), root);`);
    expect(result).toContain(
      `const runner_state = createStoreComponent({ scored: "ui8", taps: "f32" });`,
    );
    expect(result).toContain(`addComponent(world, runner_state, runner);`);
    expect(result).toContain(`runner_state.scored[runner] = false;`);
    expect(result).toContain(`runner_state.taps[runner] = 0;`);
    expect(result).toContain(`addComponent(world, ModelRef, runner);`);
    expect(result).toContain(`modelRefLabels[runner] = "orb";`);
    expect(result).toContain(`Position.x[runner] = 0;`);
    expect(result).toContain(`Rotation.z[runner] = 0;`);
    expect(result).toContain(`addComponent(world, Updatable, runner);`);
    expect(result).toContain(`addComponent(world, Touchable, runner);`);
    expect(result).toContain(`addComponent(world, TouchState, runner);`);
    expect(result).toContain(`__setEntityUpdate(runner, () => {`);
    expect(result).toContain(`__registerTouchStartHandler(runner, (__event) => {`);
    expect(result).toContain(`__registerTouchBlock(runner, runner_state.scored, runner);`);
    expect(result).toContain(
      `RuntimeFlags.visible[runner] = !(runner_state.scored[runner]) ? 1 : 0;`,
    );
    expect(result).not.toContain(`if (!(runner_state.scored[runner])) {`);
    expect(result).toContain(`runner_state.scored[runner] = true;`);
    expect(result).toContain(`runner_state.taps[runner] = runner_state.taps[runner] + 1;`);
    expect(result).toContain(
      `const __runEntityUpdate = (entity) => { __runEntityUpdateSystem(entity); };`,
    );
    expect(result).not.toContain(`const __handleTouchStart =`);
    expect(result).toContain(`if (__entitiesOverlap(runner, targetZone)) {`);
    expect(result).toContain(`__destroyEntity(targetZone);`);
    expect(result).toContain(`if (__runtime.world.time.elapsed > 2) {`);
    expect(result).toContain(
      `const soundController_ambience = __createSoundController("hum", { loop: true, volume: 0.25 });`,
    );
    expect(result).toContain(`__start();`);
  });

  it("should generate drag lifecycle handlers with pointer access", async () => {
    const document = await parse(`
      models [orb "./orb.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
            pos vec3(0, 0, 0);
          ];
          events [
            pick dragStart {
              log "pick";
            };
            follow dragMove {
              moveTo pointer;
            };
            drop dragEnd {
              if pointer.x > 1 {
                moveBy vec3(0, 0.1, 0);
              };
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`import { attachDrag } from "@7play/three-runtime/runtime/drag";`);
    expect(result).toContain(`attachDrag(__runtime);`);
    expect(result).toContain(
      `import { Draggable, DragFollowPointer, DragState, registerDragBooleanFlag as __registerDragBooleanFlagHelper, registerDragHandlers as __registerDragHandlersHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __registerDragHandlers = (entity, handlers) => __registerDragHandlersHelper(world, entity, handlers);`,
    );
    expect(result).toContain(`addComponent(world, Draggable, token);`);
    expect(result).toContain(`addComponent(world, DragFollowPointer, token);`);
    expect(result).toContain(`addComponent(world, DragState, token);`);
    expect(result).toContain(`__registerDragHandlers(token, {`);
    expect(result).toContain(`start: (__event) => {`);
    expect(result).toContain(`end: (__event) => {`);
    expect(result).not.toContain(`move: (__event) => {`);
    expect(result).not.toContain(`Position.x[token] = __runtime.world.input.pointerPosition.x;`);
    expect(result).not.toContain(`Position.y[token] = __runtime.world.input.pointerPosition.y;`);
    expect(result).not.toContain(`Position.z[token] = __runtime.world.input.pointerPosition.z;`);
    expect(result).toContain(`if (__runtime.world.input.pointerPosition.x > 1) {`);
  });

  it("should generate unrolled prefab spawn instances for ring and grid layouts", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          sourceZone stock stock regrow 1 after 3.5;
          model crate;
          scale vec3(0.6, 1.4, 0.6);
        ];
        events [
          collect enter worker {
            collectFor worker;
          };
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            scalar carried 0;
            scalar capacity 2;
            scalar harvestAmount 2;
          ];
          components [
            carrier carried carried capacity capacity;
            collector amount harvestAmount;
            model crate;
          ];
        };{
          name forest;
          spawns [
            spawn treeNode ring center vec3(1, 0, 2) radius 4 count 2 startAngle 90;
            spawn treeNode grid origin vec3(-2, 0, -1) cols 2 rows 1 step vec3(3, 0, 4);
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __spawn_forest_treeNode_0_0 = __createRuntimeEntity(new Group(), forest);`,
    );
    expect(result).toContain(
      `const __spawn_forest_treeNode_0_1 = __createRuntimeEntity(new Group(), forest);`,
    );
    expect(result).toContain(
      `const __spawn_forest_treeNode_1_0_0 = __createRuntimeEntity(new Group(), forest);`,
    );
    expect(result).toContain(
      `const __spawn_forest_treeNode_1_0_1 = __createRuntimeEntity(new Group(), forest);`,
    );
    expect(result).toContain(`addComponent(world, SourceStockState, __spawn_forest_treeNode_0_0);`);
    expect(result).toContain(`CollectorState`);
    expect(result).toContain(`attachRegrowth(__runtime);`);
    expect(result).toContain(
      `addComponent(world, SourceRegrowthState, __spawn_forest_treeNode_0_0);`,
    );
    expect(result).toContain(`SourceRegrowthState.amount[__spawn_forest_treeNode_0_0] = 1;`);
    expect(result).toContain(`SourceRegrowthState.delay[__spawn_forest_treeNode_0_0] = 3.5;`);
    expect(result).toContain(`Position.x[__spawn_forest_treeNode_0_0] += (1) + Math.cos(`);
    expect(result).toContain(`Position.z[__spawn_forest_treeNode_0_0] += (2) + Math.sin(`);
    expect(result).toContain(`amountStore: CollectorState.amount,`);
    expect(result).toContain(`amountIndex: worker,`);
    expect(result).toContain(
      `Position.x[__spawn_forest_treeNode_1_0_1] += (-2) + 1 * ((3) !== 0 ? (3) : (4));`,
    );
    expect(result).toContain(
      `Position.z[__spawn_forest_treeNode_1_0_1] += (-1) + 0 * ((4) !== 0 ? (4) : (3));`,
    );
  });

  it("should fall back to x step for grid row spacing when z step is zero", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          sourceZone stock stock;
          model crate;
        ];
      };];
      entity {
        children [{
          name forest;
          spawns [
            spawn treeNode grid origin vec3(0, 0, 0) cols 2 rows 2 step vec3(3, 0, 0);
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `Position.z[__spawn_forest_treeNode_0_1_0] += (0) + 1 * ((0) !== 0 ? (0) : (3));`,
    );
  });

  it("should prune optional runtime modules for a minimal 3d program", async () => {
    const document = await parse(`
      entity {
        children [{
          name token;
          components [
            pos vec3(0, 0, 0);
            rotate vec3(0, 0, 0);
          ];
          systems [
            moveBy vec3(0, 0.1, 0);
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, destroyRuntimeEntity as __destroyRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper } from "@7play/three-runtime/runtime/core";`,
    );
    expect(result).not.toContain(`@7play/three-runtime/runtime/assets`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/sound`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/touch`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/drag`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/overlap`);
    expect(result).toContain(`@7play/three-runtime/runtime/motion`);
    expect(result).toContain(
      `import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "@7play/three-runtime/runtime/components/motion";`,
    );
    expect(result).toContain(`attachMotion(__runtime);`);
    expect(result).not.toContain(`attachModelAssets(__runtime);`);
    expect(result).not.toContain(`attachSound(__runtime);`);
    expect(result).not.toContain(`attachTouch(__runtime);`);
    expect(result).not.toContain(`attachDrag(__runtime);`);
    expect(result).not.toContain(`attachOverlap(__runtime);`);
    expect(result).not.toContain(`const __modelUrls = {`);
    expect(result).not.toContain(`const __soundUrls = {`);
    expect(result).not.toContain(`await __loadModelAssets(__modelUrls);`);
    expect(result).not.toContain(`await __loadSoundAssets(__soundUrls);`);
    expect(result).not.toContain(
      `import { Touchable } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).not.toContain(
      `import { Draggable } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).not.toContain(`  audioListener,`);
    expect(result).not.toContain(`  modelAssets: __modelAssets,`);
    expect(result).not.toContain(`  soundBuffers: __soundBuffers,`);
    expect(result).toContain(`addComponent(world, LinearMotion, token);`);
    expect(result).toContain(`LinearMotion.y[token] = (0.1);`);
    expect(result).not.toContain(`addComponent(world, Updatable, token);`);
    expect(result).not.toContain(`__setEntityUpdate(token, () => {`);
  });

  it("should query-manage dt-scaled motion systems", async () => {
    const document = await parse(`
      entity {
        children [{
          name runner;
          components [
            pos vec3(0, 0, 0);
          ];
          systems [
            moveBy vec3((dt * 1.25), 0, 0);
            rotateBy vec3(0, (dt * 50), 0);
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`attachMotion(__runtime);`);
    expect(result).toContain(
      `import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "@7play/three-runtime/runtime/components/motion";`,
    );
    expect(result).toContain(`addComponent(world, LinearVelocity, runner);`);
    expect(result).toContain(`LinearVelocity.x[runner] = (1.25);`);
    expect(result).toContain(`addComponent(world, AngularVelocity, runner);`);
    expect(result).toContain(`AngularVelocity.y[runner] = (50);`);
    expect(result).not.toContain(`__setEntityUpdate(runner, () => {`);
  });

  it("should import touch without dragging in a touch-only program", async () => {
    const document = await parse(`
      models [orb "./orb.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
            pos vec3(0, 0, 0);
          ];
          events [
            tap touchStart {
              log "tap";
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
    );
    expect(result).toContain(`import { attachTouch } from "@7play/three-runtime/runtime/touch";`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/sound`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/drag`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/overlap`);
    expect(result).toContain(`attachModelAssets(__runtime);`);
    expect(result).toContain(`attachTouch(__runtime);`);
    expect(result).not.toContain(`attachSound(__runtime);`);
    expect(result).not.toContain(`attachDrag(__runtime);`);
    expect(result).not.toContain(`attachOverlap(__runtime);`);
    expect(result).toContain(
      `import { Touchable, TouchState, registerTouchBlock as __registerTouchBlockHelper, registerTouchStartHandler as __registerTouchStartHandlerHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __registerTouchStartHandler = (entity, handler) => __registerTouchStartHandlerHelper(world, entity, handler);`,
    );
    expect(result).toContain(
      `const __registerTouchBlock = (entity, blockStore, blockIndex) => __registerTouchBlockHelper(world, entity, blockStore, blockIndex);`,
    );
    expect(result).not.toContain(
      `import { Draggable } from "@7play/three-runtime/runtime/components/interaction";`,
    );
  });

  it("should generate isometric view in 3d runtime config", async () => {
    const document = await parse(`
      config {
        background "black";
        view isometric;
        camera follow worker bounds x -4 6 z -3 3;
      };
      entity {
        children [{
          name worker;
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __runtime = createCoreRuntime({ background: "black", view: "isometric" });`,
    );
    expect(result).toContain(`CameraFollow.target[__cameraEntity] = worker;`);
    expect(result).toContain(`CameraBounds.enabled[__cameraEntity] = 1;`);
    expect(result).toContain(`CameraBounds.minX[__cameraEntity] = -4;`);
    expect(result).toContain(`CameraBounds.maxX[__cameraEntity] = 6;`);
    expect(result).toContain(`CameraBounds.minZ[__cameraEntity] = -3;`);
    expect(result).toContain(`CameraBounds.maxZ[__cameraEntity] = 3;`);
  });

  it("should generate hud asset config in 3d runtime options", async () => {
    const document = await parse(`
      config {
        hud {
          joystick base "./joy-base.png" thumb "./joy-thumb.png" size 128;
          tutorial sprite "./swipe-sheet.png" frame 220 180 speed 6 delay 1.5;
        };
      };
      entity {};
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __runtime = createCoreRuntime({ background: "black", view: "default", hud: { joystick: { baseSrc: "./joy-base.png", thumbSrc: "./joy-thumb.png", size: 128 }, tutorial: { spriteSrc: "./swipe-sheet.png", frameWidth: 220, frameHeight: 180, speed: 6, delay: 1.5 } } });`,
    );
  });

  it("should generate cross-entity state reads", async () => {
    const document = await parse(`
      models [orb "./orb.glb"];
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
          components [
            model orb;
          ];
        };{
          name indicator;
          components [
            model orb;
            visible token.state.placed;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`const token_state = createStoreComponent({ placed: "ui8" });`);
    expect(result).toContain(`token_state.placed[token] = false;`);
    expect(result).toContain(
      `RuntimeFlags.visible[indicator] = token_state.placed[token] ? 1 : 0;`,
    );
  });

  it("should generate cross-entity state writes", async () => {
    const document = await parse(`
      models [orb "./orb.glb"];
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
          components [
            model orb;
          ];
        };{
          name panel;
          systems [
            set token.state.placed true;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`const token_state = createStoreComponent({ placed: "ui8" });`);
    expect(result).toContain(`token_state.placed[token] = false;`);
    expect(result).toContain(`token_state.placed[token] = true;`);
  });

  it("should generate unlockOnComplete progression helpers", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      entity {
        children [{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          systems [
            completeBuild;
            unlockOnComplete nextSite;
          ];
        };{
          name nextSite;
          state [
            boolean unlocked false;
          ];
          components [
            activatable unlocked unlocked;
            model crate;
            visible state.unlocked;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { addRuntimeComponent as addComponent, queryRuntime as defineQuery } from "@7play/three-runtime/runtime/bitecs";`,
    );
    expect(result).toContain(
      `import { createStoreComponent } from "@7play/three-runtime/runtime/component-store";`,
    );
    expect(result).toContain(
      `import { ProgressionBuildZone as __ProgressionBuildZone, BuildProgressState, ActivationState } from "@7play/three-runtime/runtime/components/progression";`,
    );
    expect(result).toContain(
      `const __progressionBuildZoneQuery = defineQuery([__ProgressionBuildZone, RuntimeFlags]);`,
    );
    expect(result).toContain(`addComponent(world, __ProgressionBuildZone, site);`);
    expect(result).toContain(`for (const entity of __progressionBuildZoneQuery(world)) {`);
    expect(result).toContain(`case site: {`);
    expect(result).toContain(`BuildProgressState.complete[site] = true;`);
    expect(result).toContain(`addComponent(world, ActivationState, nextSite);`);
    expect(result).toContain(`ActivationState.unlocked[nextSite] = false;`);
    expect(result).toContain(
      `RuntimeFlags.visible[nextSite] = ActivationState.unlocked[nextSite] ? 1 : 0;`,
    );
    expect(result).toContain(`ActivationState.unlocked[nextSite] = true;`);
  });

  it("should generate revealOnComplete progression helpers", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      entity {
        children [{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          systems [
            completeBuild;
            revealOnComplete reward;
          ];
        };{
          name reward;
          components [
            revealable;
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, __ProgressionBuildZone, site);`);
    expect(result).toContain(
      `RuntimeFlags.visible[reward] = BuildProgressState.complete[site] ? 1 : 0;`,
    );
  });

  it("should generate query-managed transfer helpers", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar stock 2;
          ];
          components [
            sourceZone stock stock;
            model crate;
          ];
          events [
            gather enter worker {
              collectFor worker;
            };
          ];
        };{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          events [
            deposit enter worker {
              receiveFrom worker;
            };
          ];
        };{
          name worker;
          state [
            scalar carried 0;
            scalar capacity 2;
          ];
          components [
            carrier carried carried capacity capacity;
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { attachTransfer } from "@7play/three-runtime/runtime/transfer";`,
    );
    expect(result).toContain(`attachTransfer(__runtime);`);
    expect(result).toContain(
      `import { CollectSource as __CollectSource, DepositBuild as __DepositBuild, CarrierState, SourceStockState, BuildProgressState, registerCollectRule as __registerCollectRule, registerDepositRule as __registerDepositRule } from "@7play/three-runtime/runtime/components/progression";`,
    );
    expect(result).not.toContain(
      `const __collectSourceQuery = defineQuery([__CollectSource, RuntimeFlags]);`,
    );
    expect(result).not.toContain(
      `const __depositBuildQuery = defineQuery([__DepositBuild, RuntimeFlags]);`,
    );
    expect(result).toContain(`addComponent(world, __CollectSource, source);`);
    expect(result).toContain(`__CollectSource.queued[source] = 0;`);
    expect(result).toContain(`addComponent(world, __DepositBuild, site);`);
    expect(result).toContain(`__DepositBuild.queued[site] = 0;`);
    expect(result).toContain(
      `__registerOverlapQueue(source, worker, __CollectSource.queued, source, { });`,
    );
    expect(result).toContain(
      `__registerOverlapQueue(site, worker, __DepositBuild.queued, site, { });`,
    );
    expect(result).toContain(`__registerCollectRule(source, {`);
    expect(result).toContain(`stockStore: SourceStockState.stock,`);
    expect(result).toContain(`carriedStore: CarrierState.carried,`);
    expect(result).toContain(`capacityStore: CarrierState.capacity,`);
    expect(result).toContain(`__registerDepositRule(site, {`);
    expect(result).toContain(`progressStore: BuildProgressState.progress,`);
    expect(result).toContain(`goalStore: BuildProgressState.goal,`);
    expect(result).toContain(`carriedStore: CarrierState.carried,`);
  });

  it("should live-update dynamic position components", async () => {
    const document = await parse(`
      models [orb "./orb.glb"];
      entity {
        children [{
          name worker;
          components [
            model orb;
            pos vec3(0, 0, 0);
          ];
        };{
          name cargo;
          components [
            model orb;
            pos vec3((worker.pos.x + 1), (worker.pos.y + 2), (worker.pos.z + 3));
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, Updatable, cargo);`);
    expect(result).toContain(`Position.x[cargo] = Position.x[worker] + 1;`);
    expect(result).toContain(`Position.y[cargo] = Position.y[worker] + 2;`);
    expect(result).toContain(`Position.z[cargo] = Position.z[worker] + 3;`);
  });

  it("should generate 3d enter and exit lifecycle events", async () => {
    const document = await parse(`
      models [orb "./orb.glb", zone "./zone.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
          ];
          events [
            entered enter targetZone {
              log "entered";
            };
            exited exit targetZone {
              log "exited";
            };
          ];
        };{
          name targetZone;
          components [
            model zone;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { attachOverlap } from "@7play/three-runtime/runtime/overlap";`,
    );
    expect(result).toContain(`attachOverlap(__runtime);`);
    expect(result).toContain(
      `import { OverlapLifecycle, registerOverlapBooleanFlag as __registerOverlapBooleanFlagHelper, registerOverlapEnter as __registerOverlapEnterHelper, registerOverlapExit as __registerOverlapExitHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __registerOverlapEnter = (entity, target, callback) => __registerOverlapEnterHelper(world, entity, target, callback);`,
    );
    expect(result).toContain(
      `const __registerOverlapExit = (entity, target, callback) => __registerOverlapExitHelper(world, entity, target, callback);`,
    );
    expect(result).toContain(`addComponent(world, OverlapLifecycle, token);`);
    expect(result).toContain(`__registerOverlapEnter(token, targetZone, () => {`);
    expect(result).toContain(`console.log("entered");`);
    expect(result).toContain(`__registerOverlapExit(token, targetZone, () => {`);
    expect(result).toContain(`console.log("exited");`);
  });

  it("should split overlap hover flags from remaining enter logic", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      entity {
        children [{
          name buildPad;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
            boolean hovered false;
          ];
          components [
            buildZone progress progress goal goal complete complete hovered hovered;
            model crate;
          ];
          events [
            workerEnter enter worker {
              if worker.state.dragging {
                set state.hovered true;
              };
              if worker.state.dragging && !state.complete {
                receiveFrom worker;
              };
            };
            workerExit exit worker {
              set state.hovered false;
            };
          ];
        };{
          name worker;
          state [
            boolean dragging false;
            scalar carried 0;
            scalar capacity 2;
          ];
          components [
            draggable dragging dragging;
            carrier carried carried capacity capacity;
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `__registerOverlapBooleanFlag(buildPad, worker, BuildProgressState.hovered, buildPad, { gateStore: DragState.active, gateIndex: worker });`,
    );
    expect(result).toContain(
      `__registerOverlapQueue(buildPad, worker, __DepositBuild.queued, buildPad, { gateStore: DragState.active, gateIndex: worker, blockStore: BuildProgressState.complete, blockIndex: buildPad });`,
    );
    expect(result).not.toContain(`__registerOverlapEnter(buildPad, worker, () => {`);
    expect(result).not.toContain(`buildPad_state.hovered[buildPad] = true;`);
    expect(result).not.toContain(`__DepositBuild.queued[buildPad] = 1;`);
    expect(result).not.toContain(`__registerOverlapExit(buildPad, worker, () => {`);
  });
});
