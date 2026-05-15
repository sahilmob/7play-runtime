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

    expect(result).toContain(`import { addComponent, defineComponent, Types } from "bitecs";`);
    expect(result).toContain(`import { Euler, Group, Vector3 } from "three";`);
    expect(result).toContain(
      `import { createCoreRuntime } from "@7play/three-runtime/runtime/core";`,
    );
    expect(result).toContain(
      `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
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
    expect(result).toContain(`  RuntimeFlags,`);
    expect(result).toContain(`  createRuntimeEntity: __createRuntimeEntity,`);
    expect(result).toContain(`await __loadModelAssets(__modelUrls);`);
    expect(result).toContain(`await __loadSoundAssets(__soundUrls);`);
    expect(result).toContain(`const root = __createRuntimeEntity(new Group());`);
    expect(result).toContain(
      `const runner = __createRuntimeEntity(__modelAssets["orb"].scene.clone(), root);`,
    );
    expect(result).toContain(
      `const runner_state = defineComponent({ scored: Types.ui8, taps: Types.f32 });`,
    );
    expect(result).toContain(`addComponent(world, runner_state, runner);`);
    expect(result).toContain(`runner_state.scored[runner] = false;`);
    expect(result).toContain(`runner_state.taps[runner] = 0;`);
    expect(result).toContain(`addComponent(world, Updatable, runner);`);
    expect(result).toContain(`addComponent(world, Touchable, runner);`);
    expect(result).toContain(`__updateHandlers[runner] = () => {`);
    expect(result).toContain(`__touchHandlers[runner] = (__event) => {`);
    expect(result).toContain(
      `RuntimeFlags.visible[runner] = !(runner_state.scored[runner]) ? 1 : 0;`,
    );
    expect(result).toContain(`runner_state.scored[runner] = true;`);
    expect(result).toContain(`runner_state.taps[runner] = runner_state.taps[runner] + 1;`);
    expect(result).toContain(
      `const __runEntityUpdate = (entity) => { __updateHandlers[entity]?.(); };`,
    );
    expect(result).toContain(
      `const __handleTouchStart = (entity, __event) => { __touchHandlers[entity]?.(__event); };`,
    );
    expect(result).toContain(`if (__entitiesOverlap(runner, targetZone)) {`);
    expect(result).toContain(`__destroyEntity(targetZone);`);
    expect(result).toContain(`if (__runtime.time > 2) {`);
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
    expect(result).toContain(`  Draggable,`);
    expect(result).toContain(`  pointerPosition: __pointerPosition,`);
    expect(result).toContain(`addComponent(world, Draggable, token);`);
    expect(result).toContain(`__dragStartHandlers[token] = (__event) => {`);
    expect(result).toContain(`__dragMoveHandlers[token] = (__event) => {`);
    expect(result).toContain(`__dragEndHandlers[token] = (__event) => {`);
    expect(result).toContain(`__object3D(token).position.copy(__runtime.pointerPosition.clone());`);
    expect(result).toContain(`if (__runtime.pointerPosition.x > 1) {`);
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
      `import { createCoreRuntime } from "@7play/three-runtime/runtime/core";`,
    );
    expect(result).not.toContain(`@7play/three-runtime/runtime/assets`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/sound`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/touch`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/drag`);
    expect(result).not.toContain(`@7play/three-runtime/runtime/overlap`);
    expect(result).not.toContain(`attachModelAssets(__runtime);`);
    expect(result).not.toContain(`attachSound(__runtime);`);
    expect(result).not.toContain(`attachTouch(__runtime);`);
    expect(result).not.toContain(`attachDrag(__runtime);`);
    expect(result).not.toContain(`attachOverlap(__runtime);`);
    expect(result).not.toContain(`const __modelUrls = {`);
    expect(result).not.toContain(`const __soundUrls = {`);
    expect(result).not.toContain(`await __loadModelAssets(__modelUrls);`);
    expect(result).not.toContain(`await __loadSoundAssets(__soundUrls);`);
    expect(result).not.toContain(`  Touchable,`);
    expect(result).not.toContain(`  Draggable,`);
    expect(result).not.toContain(`  audioListener,`);
    expect(result).not.toContain(`  modelAssets: __modelAssets,`);
    expect(result).not.toContain(`  soundBuffers: __soundBuffers,`);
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
    expect(result).toContain(`  Touchable,`);
    expect(result).not.toContain(`  Draggable,`);
  });

  it("should generate isometric view in 3d runtime config", async () => {
    const document = await parse(`
      config {
        background "black";
        view isometric;
      };
      entity {
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "threejs",
    });

    expect(result).toContain(
      `const __runtime = createCoreRuntime({ background: "black", view: "isometric" });`,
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

    expect(result).toContain(`const token_state = defineComponent({ placed: Types.ui8 });`);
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

    expect(result).toContain(`const token_state = defineComponent({ placed: Types.ui8 });`);
    expect(result).toContain(`token_state.placed[token] = false;`);
    expect(result).toContain(`token_state.placed[token] = true;`);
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
    expect(result).toContain(
      `__object3D(cargo).position.copy(new Vector3(__object3D(worker).position.x + 1, __object3D(worker).position.y + 2, __object3D(worker).position.z + 3));`,
    );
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
    expect(result).toContain(`const __overlapState_token_entered = { active: false };`);
    expect(result).toContain(`const __overlapState_token_exited = { active: false };`);
    expect(result).toContain(
      `const __isOverlapping_token_entered = __entitiesOverlap(token, targetZone);`,
    );
    expect(result).toContain(
      `if (__isOverlapping_token_entered && !__overlapState_token_entered.active) {`,
    );
    expect(result).toContain(`} else if (__overlapState_token_exited.active) {`);
  });
});
