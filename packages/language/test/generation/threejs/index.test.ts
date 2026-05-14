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
              if overlaps(runner, goalZone) {
                entity goalZone.destroy();
              };
              if time > 2 {
                moveBy vec3(0, 0.1, 0);
              };
            };
          ];
        };{
          name goalZone;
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
    expect(result).toContain(`import { createThreeRuntime } from "@7play/three-runtime/runtime";`);
    expect(result).toContain(`const __modelUrls = {`);
    expect(result).toContain(`orb: "./orb.glb"`);
    expect(result).toContain(`collect: "./collect.mp3"`);
    expect(result).toContain(`const __runtime = createThreeRuntime();`);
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
    expect(result).toContain(`if (__entitiesOverlap(runner, goalZone)) {`);
    expect(result).toContain(`__destroyEntity(goalZone);`);
    expect(result).toContain(`if (__runtime.time > 2) {`);
    expect(result).toContain(
      `const soundController_ambience = __createSoundController("hum", { loop: true, volume: 0.25 });`,
    );
    expect(result).toContain(`__start();`);
  });
});
