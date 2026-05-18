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
      `import { ModelRef } from "@7play/three-runtime/runtime/components/render";`,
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
    expect(result).toContain(`ModelRef.label[runner] = __internRuntimeString(world, "orb");`);
    expect(result).toContain(`addComponent(world, ModelRef, runner);`);
    expect(
      result.indexOf(`ModelRef.label[runner] = __internRuntimeString(world, "orb");`),
    ).toBeLessThan(result.indexOf(`addComponent(world, ModelRef, runner);`));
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

  it("should generate animated model selection components from string state", async () => {
    const document = await parse(`
      models [worker "./worker.glb"];
      entity {
        children [{
          name harvester;
          state [
            string animation "idle";
          ];
          components [
            model worker;
            animate state.animation fade 0.2;
          ];
          systems [
            if time > 1 {
              set state.animation "walk";
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { AnimationSelection } from "@7play/three-runtime/runtime/components/animation";`,
    );
    expect(result).toContain(`attachModelAssets(__runtime);`);
    expect(result).toContain(
      `AnimationSelection.clip[harvester] = __internRuntimeString(world, __resolveRuntimeString(world, harvester_state_strings.animation[harvester]));`,
    );
    expect(result).toContain(`AnimationSelection.fade[harvester] = 0.2;`);
    expect(result).toContain(`addComponent(world, AnimationSelection, harvester);`);
    expect(result).toContain(
      `harvester_state_strings.animation[harvester] = __internRuntimeString(world, "idle");`,
    );
    expect(result).toContain(
      `harvester_state_strings.animation[harvester] = __internRuntimeString(world, "walk");`,
    );
    expect(result).toContain(
      `AnimationSelection.clip[harvester] = __internRuntimeString(world, __resolveRuntimeString(world, harvester_state_strings.animation[harvester]));`,
    );
  });

  it("should lower string state to ECS-backed string handles", async () => {
    const document = await parse(`
      entity {
        children [{
          name greeter;
          state [
            string label "hello";
          ];
          events [
            tick update {
              log state.label;
              set state.label "world";
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { internRuntimeString as __internRuntimeString, resolveRuntimeString as __resolveRuntimeString } from "@7play/three-runtime/runtime/string-table";`,
    );
    expect(result).toContain(
      `const greeter_state_strings = createStoreComponent({ label: "ui32" });`,
    );
    expect(result).toContain(`addComponent(world, greeter_state_strings, greeter);`);
    expect(result).toContain(
      `greeter_state_strings.label[greeter] = __internRuntimeString(world, "hello");`,
    );
    expect(result).toContain(
      `console.log(__resolveRuntimeString(world, greeter_state_strings.label[greeter]));`,
    );
    expect(result).toContain(
      `greeter_state_strings.label[greeter] = __internRuntimeString(world, "world");`,
    );
  });

  it("should generate unrolled prefab spawn instances for ring and grid layouts", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
          scalar regrowDelay 3.5;
          scalar regrowTimer 0;
          boolean depleted false;
        ];
        components [
          model crate;
          scale vec3(0.6, 1.4, 0.6);
        ];
        systems [
          if state.stock > 0 {
            set state.depleted false;
            set state.regrowTimer 0;
          };
          if state.stock <= 0 && !state.depleted {
            set state.depleted true;
            set state.regrowTimer state.regrowDelay;
          };
          if state.depleted && state.regrowTimer > 0 {
            set state.regrowTimer (state.regrowTimer - dt);
          };
          if state.depleted && state.regrowTimer <= 0 {
            set state.stock 1;
            set state.depleted false;
            set state.regrowTimer 0;
          };
        ];
        events [
          collect enter worker {
            repeat count worker.state.harvestAmount as index {
            if worker.state.carried < worker.state.capacity && state.stock > 0 {
              set state.stock (state.stock - 1);
              set worker.state.carried (worker.state.carried + 1);
            };
          };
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

    expect(result).toContain(`const __renderTemplate_prefab_treeNode = (__renderParent) => {`);
    expect(result).toContain(
      `const __renderState_prefab_treeNode = createStoreComponent({ stock: "f32", regrowDelay: "f32", regrowTimer: "f32", depleted: "ui8" });`,
    );
    expect(result).toContain(`addComponent(world, Updatable, __renderRoot);`);
    expect(result).toContain(
      `for (let local_spawnIndex_0 = 0, local_spawnIndex_0_count = Math.max(0, Math.floor(2)); local_spawnIndex_0 < local_spawnIndex_0_count; local_spawnIndex_0 += 1) {`,
    );
    expect(result).toContain(
      `__reconcileOwnedEntity(forest, ["__spawn:0", String(local_spawnIndex_0)].join(":"), "prefab:treeNode", () => {`,
    );
    expect(result).toContain(
      `for (let local_spawnRow_1 = 0, local_spawnRow_1_count = Math.max(0, Math.floor(1)); local_spawnRow_1 < local_spawnRow_1_count; local_spawnRow_1 += 1) {`,
    );
    expect(result).toContain(
      `for (let local_spawnCol_1 = 0, local_spawnCol_1_count = Math.max(0, Math.floor(2)); local_spawnCol_1 < local_spawnCol_1_count; local_spawnCol_1 += 1) {`,
    );
    expect(result).toContain(
      `__reconcileOwnedEntity(forest, ["__spawn:1", String(local_spawnRow_1), String(local_spawnCol_1)].join(":"), "prefab:treeNode", () => {`,
    );
    expect(result).toContain(`const __spawnEntity = __renderTemplate_prefab_treeNode(forest);`);
    expect(result).toContain(
      `Position.x[__spawnEntity] += (1) + Math.cos(((90 + local_spawnIndex_0 / 2 * 360) * Math.PI) / 180) * (4);`,
    );
    expect(result).toContain(
      `Position.z[__spawnEntity] += (2) + Math.sin(((90 + local_spawnIndex_0 / 2 * 360) * Math.PI) / 180) * (4);`,
    );
    expect(result).toContain(
      `Position.x[__spawnEntity] += (-2) + local_spawnCol_1 * ((3) !== 0 ? (3) : (4));`,
    );
    expect(result).toContain(
      `Position.z[__spawnEntity] += (-1) + local_spawnRow_1 * ((4) !== 0 ? (4) : (3));`,
    );
  });

  it("should spawn prefab instances through the shared template instantiation path", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
          string label "tree";
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
        systems [
          set state.stock (state.stock + 1);
        ];
        events [
          tick update {
            log state.label;
          };
        ];
      };];
      entity {
        children [{
          name grove;
          spawns [
            spawn treeNode ring center vec3(0, 0, 0) radius 2 count 3 startAngle 0;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`const __renderTemplate_prefab_treeNode = (__renderParent) => {`);
    expect(result).toContain(
      `const __renderState_prefab_treeNode = createStoreComponent({ stock: "f32" });`,
    );
    expect(result).toContain(
      `const __renderStateStrings_prefab_treeNode = createStoreComponent({ label: "ui32" });`,
    );
    expect(result).toContain(
      `__renderStateStrings_prefab_treeNode.label[__renderRoot] = __internRuntimeString(world, "tree");`,
    );
    expect(result).toContain(`addComponent(world, Updatable, __renderRoot);`);
    expect(result).toContain(`__setEntityUpdate(__renderRoot, () => {`);
    expect(result).toContain(
      `__renderState_prefab_treeNode.stock[__renderRoot] = __renderState_prefab_treeNode.stock[__renderRoot] + 1;`,
    );
    expect(result).toContain(
      `console.log(__resolveRuntimeString(world, __renderStateStrings_prefab_treeNode.label[__renderRoot]));`,
    );
    expect(result).toContain(
      `__reconcileOwnedEntity(grove, ["__spawn:0", String(local_spawnIndex_0)].join(":"), "prefab:treeNode", () => {`,
    );
  });

  it("should keep spawn and repeated render ownership keys separate on the same owner", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        children [{
          name owner;
          state [
            scalar carried 2;
          ];
          spawns [
            spawn woodBundle at vec3(0, 0, 0);
          ];
          systems [
            repeat count state.carried as index {
              render prefab woodBundle with [
                pos vec3(index, 0, 0);
              ];
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `__reconcileOwnedEntity(owner, "__spawn:0", "prefab:woodBundle", () => {`,
    );
    expect(result).toContain(
      `__reconcileRepeatedEntity(owner, ["__render:render_0", String(local_index)].join(":"), "prefab:woodBundle"`,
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
      `__reconcileOwnedEntity(forest, ["__spawn:0", String(local_spawnRow_0), String(local_spawnCol_0)].join(":"), "prefab:treeNode", () => {`,
    );
    expect(result).toContain(
      `Position.z[__spawnEntity] += (0) + local_spawnRow_0 * ((0) !== 0 ? (0) : (3));`,
    );
  });

  it("should defer spawn declaration wiring so sibling order does not matter", async () => {
    const groveFirst = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          model crate;
        ];
        systems [
          while overlapping worker {
            if worker.state.carried < 1 && state.stock > 0 {
              set state.stock 0;
              set worker.state.carried 1;
            };
          };
        ];
      };];
      entity {
        children [{
          name grove;
          spawns [
            spawn treeNode ring center vec3(0, 0, 0) radius 2 count 3 startAngle 0;
          ];
        };{
          name worker;
          state [
            scalar carried 0;
          ];
          components [
            model crate;
          ];
        };];
      };
    `);

    const workerFirst = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          model crate;
        ];
        systems [
          while overlapping worker {
            if worker.state.carried < 1 && state.stock > 0 {
              set state.stock 0;
              set worker.state.carried 1;
            };
          };
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            scalar carried 0;
          ];
          components [
            model crate;
          ];
        };{
          name grove;
          spawns [
            spawn treeNode ring center vec3(0, 0, 0) radius 2 count 3 startAngle 0;
          ];
        };];
      };
    `);

    const groveFirstResult = generate(groveFirst.parseResult.value, "", "", {
      backend: "threejs",
    });
    const workerFirstResult = generate(workerFirst.parseResult.value, "", "", {
      backend: "threejs",
    });

    for (const result of [groveFirstResult, workerFirstResult]) {
      const workerDeclaration = `const worker = __createRuntimeEntity(new Group(), root);`;
      const spawnReconcile = `__reconcileOwnedEntity(grove, ["__spawn:0", String(local_spawnIndex_0)].join(":"), "prefab:treeNode", () => {`;

      expect(result).toContain(spawnReconcile);
      expect(result).toMatch(/__registerOverlapWhile\([^,]+,\s*worker,\s*\(\)\s*=>\s*\{/);
      expect(result.indexOf(workerDeclaration)).toBeGreaterThan(-1);
      expect(result.indexOf(spawnReconcile)).toBeGreaterThan(result.indexOf(workerDeclaration));
    }
  });

  it("should generate cached repeated render loops from repeat + render statements", async () => {
    const document = await parse(`
      models [worker "./worker.glb", crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            scalar carried 0;
          ];
          components [
            model worker;
          ];
          systems [
            repeat count state.carried as index {
              render prefab woodBundle with [
                pos vec3((-0.02 - (index * 0.23)), (1.04 + (index * 0.2)), (0.22 - (index * 0.16)));
                scale (0.24 - (index * 0.04));
              ];
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `import { beginRepeatedRenderFrame as __beginRepeatedRenderFrameHelper, endRepeatedRenderFrame as __endRepeatedRenderFrameHelper, reconcileOwnedEntity as __reconcileOwnedEntityHelper, reconcileRepeatedEntity as __reconcileRepeatedEntityHelper } from "@7play/three-runtime/runtime/repeated-render";`,
    );
    expect(result).toContain(
      `const __reconcileOwnedEntity = (entity, key, templateKey, createEntity, updateEntity) => __reconcileOwnedEntityHelper(__runtime, entity, key, templateKey, createEntity, updateEntity);`,
    );
    expect(result).toContain(
      `const __beginRepeatedRenderFrame = (entity) => __beginRepeatedRenderFrameHelper(__runtime, entity);`,
    );
    expect(result).toContain(`const __renderTemplate_prefab_woodBundle = (__renderParent) => {`);
    expect(result).toContain(`addComponent(world, Updatable, worker);`);
    expect(result).toContain(`__beginRepeatedRenderFrame(worker);`);
    expect(result).toContain(
      `for (let local_index = 0, local_index_count = Math.max(0, Math.floor(worker_state.carried[worker])); local_index < local_index_count; local_index += 1) {`,
    );
    expect(result).toContain(`__reconcileRepeatedEntity(worker, [`);
    expect(result).toContain(`"__render:render_0"`);
    expect(result).toContain(`String(local_index)`);
    expect(result).toContain(`"prefab:woodBundle"`);
    expect(result).toContain(`const __renderEntity = __renderTemplate_prefab_woodBundle(worker);`);
    expect(result).toContain(`Position.x[__renderEntity] = -0.02 - local_index * 0.23;`);
    expect(result).toContain(`Scale.x[__renderEntity] = 0.24 - local_index * 0.04;`);
    expect(result).toContain(`__endRepeatedRenderFrame(worker);`);
  });

  it("should generate stable nested repeated render loops with distinct bare loop bindings", async () => {
    const document = await parse(`
      models [worker "./worker.glb", crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            scalar carried 0;
            scalar layerCount 2;
          ];
          components [
            model worker;
          ];
          systems [
            repeat count state.carried as stackIndex {
              repeat count state.layerCount as rowIndex {
                render prefab woodBundle with [
                  pos vec3(stackIndex, rowIndex, 0);
                  scale (1 - (stackIndex / 10));
                ];
              };
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `for (let local_stackIndex = 0, local_stackIndex_count = Math.max(0, Math.floor(worker_state.carried[worker])); local_stackIndex < local_stackIndex_count; local_stackIndex += 1) {`,
    );
    expect(result).toContain(
      `for (let local_rowIndex = 0, local_rowIndex_count = Math.max(0, Math.floor(worker_state.layerCount[worker])); local_rowIndex < local_rowIndex_count; local_rowIndex += 1) {`,
    );
    expect(result).toContain(`String(local_stackIndex)`);
    expect(result).toContain(`String(local_rowIndex)`);
    expect(result).toContain(`Position.x[__renderEntity] = local_stackIndex;`);
    expect(result).toContain(`Position.y[__renderEntity] = local_rowIndex;`);
    expect(result).toContain(`Scale.x[__renderEntity] = 1 - local_stackIndex / 10;`);
  });

  it("should generate render templates for repeated prefab and entity targets", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
          pos vec3(0, 0.4, 0);
          scale 0.5;
        ];
        children [{
          name topper;
          components [
            model crate;
            pos vec3(0, 0.2, 0);
            scale 0.25;
          ];
        };];
      };];
      entity {
        children [{
          name marker;
          components [
            model crate;
            pos vec3(0, 1, 0);
          ];
        };{
          name worker;
          state [
            scalar carried 0;
          ];
          systems [
            repeat count state.carried as stackIndex {
              render prefab woodBundle with [
                pos vec3(stackIndex, 0, 0);
              ];
              render entity marker with [
                pos vec3(0, stackIndex, 0);
              ];
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`const __renderTemplate_prefab_woodBundle = (__renderParent) => {`);
    expect(result).toContain(`Position.x[__renderRoot] = 0;`);
    expect(result).toContain(`Position.y[__renderRoot] = 0.4;`);
    expect(result).toContain(`Scale.x[__renderRoot] = 0.5;`);
    expect(result).toContain(
      `const __renderRoot_topper = __createRuntimeEntity(new Group(), __renderRoot);`,
    );
    expect(result).toContain(`Position.y[__renderRoot_topper] = 0.2;`);
    expect(result).toContain(`const __renderTemplate_entity_marker = (__renderParent) => {`);
    expect(result).toContain(
      `__reconcileRepeatedEntity(worker, ["__render:render_0", String(local_stackIndex)].join(":"), "prefab:woodBundle"`,
    );
    expect(result).toContain(
      `__reconcileRepeatedEntity(worker, ["__render:render_1", String(local_stackIndex)].join(":"), "entity:marker"`,
    );
    expect(result).toContain(`Position.x[__renderEntity] = local_stackIndex;`);
    expect(result).toContain(`Position.y[__renderEntity] = local_stackIndex;`);
  });

  it("should hoist local state storage for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar stock 2;
          string label "wood";
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __renderState_prefab_woodBundle = createStoreComponent({ stock: "f32" });`,
    );
    expect(result).toContain(
      `const __renderStateStrings_prefab_woodBundle = createStoreComponent({ label: "ui32" });`,
    );
    expect(result).toContain(`addComponent(world, __renderState_prefab_woodBundle, __renderRoot);`);
    expect(result).toContain(`__renderState_prefab_woodBundle.stock[__renderRoot] = 2;`);
    expect(result).toContain(
      `__renderStateStrings_prefab_woodBundle.label[__renderRoot] = __internRuntimeString(world, "wood");`,
    );
  });

  it("should register update handlers for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar bob 0;
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
        systems [
          set state.bob (state.bob + 1);
          moveBy vec3(0, state.bob, 0);
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, Updatable, __renderRoot);`);
    expect(result).toContain(`__setEntityUpdate(__renderRoot, () => {`);
    expect(result).toContain(
      `__renderState_prefab_woodBundle.bob[__renderRoot] = __renderState_prefab_woodBundle.bob[__renderRoot] + 1;`,
    );
    expect(result).toContain(`addComponent(world, LinearMotion, __renderRoot);`);
    expect(result).toContain(
      `LinearMotion.y[__renderRoot] = (__renderState_prefab_woodBundle.bob[__renderRoot]);`,
    );
  });

  it("should register update-event bodies for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar bob 0;
        ];
        components [
          model crate;
        ];
        events [
          tick update {
            set state.bob (state.bob + 1);
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`__setEntityUpdate(__renderRoot, () => {`);
    expect(result).toContain(
      `__renderState_prefab_woodBundle.bob[__renderRoot] = __renderState_prefab_woodBundle.bob[__renderRoot] + 1;`,
    );
  });

  it("should register touch handlers for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          boolean touched false;
        ];
        components [
          model crate;
        ];
        events [
          press touchStart {
            set state.touched true;
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, Touchable, __renderRoot);`);
    expect(result).toContain(`addComponent(world, TouchState, __renderRoot);`);
    expect(result).toContain(`__registerTouchStartHandler(__renderRoot, (__event) => {`);
    expect(result).toContain(`__renderState_prefab_woodBundle.touched[__renderRoot] = true;`);
  });

  it("should register drag handlers for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          boolean dragging false;
          scalar moves 0;
        ];
        components [
          model crate;
        ];
        events [
          pick dragStart {
            set state.dragging true;
            set state.moves (state.moves + 1);
          };
          move dragMove {
            moveTo pointer;
          };
          drop dragEnd {
            set state.dragging false;
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, Draggable, __renderRoot);`);
    expect(result).toContain(`addComponent(world, DragState, __renderRoot);`);
    expect(result).toContain(`addComponent(world, DragFollowPointer, __renderRoot);`);
    expect(result).toContain(
      `__registerDragBooleanFlag(__renderRoot, __renderState_prefab_woodBundle.dragging, __renderRoot);`,
    );
    expect(result).toContain(`__registerDragHandlers(__renderRoot, {`);
    expect(result).toContain(`__renderState_prefab_woodBundle.dragging[__renderRoot] = false;`);
    expect(result).toContain(
      `__renderState_prefab_woodBundle.moves[__renderRoot] = __renderState_prefab_woodBundle.moves[__renderRoot] + 1;`,
    );
  });

  it("should register overlap handlers for rendered prefab templates", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar visits 0;
        ];
        components [
          model crate;
        ];
        events [
          entered enter targetZone {
            set state.visits (state.visits + 1);
          };
          exited exit targetZone {
            log "left";
          };
        ];
      };];
      entity {
        children [{
          name targetZone;
          components [
            model crate;
          ];
        };];
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`addComponent(world, OverlapLifecycle, __renderRoot);`);
    expect(result).toContain(`__registerOverlapEnter(__renderRoot, targetZone, () => {`);
    expect(result).toContain(`__registerOverlapExit(__renderRoot, targetZone, () => {`);
    expect(result).toContain(
      `__renderState_prefab_woodBundle.visits[__renderRoot] = __renderState_prefab_woodBundle.visits[__renderRoot] + 1;`,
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

  it("should generate debug runtime options and entity names", async () => {
    const document = await parse(`
      config {
        debug [
          inspector;
          overlapsVerbose;
          overlaps;
        ];
      };
      models [crate "./crate.glb"];
      entity {
        children [{
          name worker;
          components [
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __runtime = createCoreRuntime({ background: "black", view: "default", debug: { overlaps: true, overlapsVerbose: true, inspector: true } });`,
    );
    expect(result).toContain(
      `const __setDebugEntityName = (entity, name) => { world.metadata.entityNames[entity] = name; };`,
    );
    expect(result).toContain(`__setDebugEntityName(worker, "worker");`);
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

  it("should generate while-overlapping overlap callbacks", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar stock 2;
          ];
          components [
            
            model crate;
          ];
          systems [
            while overlapping worker {
              if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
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
            
            model crate;
          ];
          systems [
            while overlapping worker {
              if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
            };
          ];
        };{
          name worker;
          state [
            scalar carried 0;
            scalar capacity 2;
          ];
          components [
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).not.toContain(`attachTransfer(__runtime);`);
    expect(result).not.toContain(`QueuedStockTransfer`);
    expect(result).not.toContain(`QueuedProgressTransfer`);
    expect(result).toContain(
      `import { OverlapLifecycle, registerOverlapBooleanFlag as __registerOverlapBooleanFlagHelper, registerOverlapEnter as __registerOverlapEnterHelper, registerOverlapExit as __registerOverlapExitHelper, registerOverlapWhile as __registerOverlapWhileHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __registerOverlapWhile = (entity, target, callback) => __registerOverlapWhileHelper(world, entity, target, callback);`,
    );
    expect(result).toContain(`__registerOverlapWhile(source, worker, () => {`);
    expect(result).toContain(`__registerOverlapWhile(site, worker, () => {`);
  });

  it("should generate owner-driven visual projections from visuals blocks", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      prefabs [{
        name marker;
        components [
          model crate;
        ];
      };];
      entity {
        children [{
          name owner;
          state [
            boolean active true;
          ];
          visuals [
            if state.active {
              render prefab marker with [
                pos vec3(0, 1, 0);
              ];
            };
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(`__beginRepeatedRenderFrame(owner);`);
    expect(result).toContain(`if (owner_state.active[owner]) {`);
    expect(result).toContain(
      `__reconcileRepeatedEntity(owner, "__render:render_0", "prefab:marker", () => {`,
    );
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
      `import { OverlapLifecycle, registerOverlapBooleanFlag as __registerOverlapBooleanFlagHelper, registerOverlapEnter as __registerOverlapEnterHelper, registerOverlapExit as __registerOverlapExitHelper, registerOverlapWhile as __registerOverlapWhileHelper } from "@7play/three-runtime/runtime/components/interaction";`,
    );
    expect(result).toContain(
      `const __registerOverlapEnter = (entity, target, callback) => __registerOverlapEnterHelper(world, entity, target, callback);`,
    );
    expect(result).toContain(
      `const __registerOverlapExit = (entity, target, callback) => __registerOverlapExitHelper(world, entity, target, callback);`,
    );
    expect(result).toContain(
      `const __registerOverlapWhile = (entity, target, callback) => __registerOverlapWhileHelper(world, entity, target, callback);`,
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
            
            model crate;
          ];
          events [
            workerEnter enter worker {
              if worker.state.dragging {
                set state.hovered true;
              };
              if worker.state.dragging && !state.complete {
                if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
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
            model crate;
          ];
        };];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `__registerOverlapBooleanFlag(buildPad, worker, buildPad_state.hovered, buildPad, { gateStore: DragState.active, gateIndex: worker });`,
    );
    expect(result).toContain(`__registerOverlapEnter(buildPad, worker, () => {`);
    expect(result).not.toContain(`buildPad_state.hovered[buildPad] = true;`);
    expect(result).not.toContain(`__registerOverlapExit(buildPad, worker, () => {`);
  });

  it("should generate repeat each vec3 loops from authored positions lists", async () => {
    const document = await parse(`
      models [crate "./crate.glb"];
      positions [
        boardBlueSlots [
          vec3(-1.4, 0, 1.4);
          vec3(-0.84, 0, 1.4);
        ];
      ];
      prefabs [{
        name marker;
        components [
          model crate;
        ];
      };];
      entity {
        state [
          scalar stock 2;
        ];
        systems [
          repeat each slot, index in boardBlueSlots {
            if state.stock > index {
              render prefab marker with [
                pos slot;
              ];
            };
          };
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `for (let local_index = 0, local_slot_items = [{ x: -1.4, y: 0, z: 1.4 }, { x: -0.84, y: 0, z: 1.4 }]; local_index < local_slot_items.length; local_index += 1) {`,
    );
    expect(result).toContain(`const local_slot = local_slot_items[local_index];`);
    expect(result).toContain(`if (root_state.stock[root] > local_index) {`);
    expect(result).toContain(`Position.x[__renderEntity] = local_slot.x;`);
    expect(result).toContain(`Position.z[__renderEntity] = local_slot.z;`);
  });
});
