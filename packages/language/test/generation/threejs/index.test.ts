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

    expect(result).toContain(
      `import { addComponent, addEntity, createWorld, defineComponent, defineQuery, hasComponent, removeEntity, Types } from "bitecs";`,
    );
    expect(result).toContain(
      `import { Audio, AudioListener, AudioLoader, Box3, Clock, Euler, Group, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three";`,
    );
    expect(result).toContain(`import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";`);
    expect(result).toContain(`const __modelUrls = {`);
    expect(result).toContain(`orb: "./orb.glb"`);
    expect(result).toContain(`collect: "./collect.mp3"`);
    expect(result).toContain(`const world = createWorld();`);
    expect(result).toContain(
      `const RuntimeFlags = defineComponent({ alive: Types.ui8, visible: Types.ui8 });`,
    );
    expect(result).toContain(`const __runtimeQuery = defineQuery([Transform, RuntimeFlags]);`);
    expect(result).toContain(`const __updatableQuery = defineQuery([Updatable, RuntimeFlags]);`);
    expect(result).toContain(
      `await Promise.all(Object.entries(__modelUrls).map(async ([name, url]) => {`,
    );
    expect(result).toContain(`__modelAssets[name] = await __gltfLoader.loadAsync(url);`);
    expect(result).toContain(`const root = __createRuntimeEntity(new Group());`);
    expect(result).toContain(
      `const runner = __createRuntimeEntity(__modelAssets["orb"].scene.clone(), root);`,
    );
    expect(result).toContain(
      `__registerUpdate(runner, () => { RuntimeFlags.visible[runner] = !(runner_state.scored) ? 1 : 0; });`,
    );
    expect(result).toContain(`renderer.domElement.addEventListener("pointerdown", (__event) => {`);
    expect(result).toContain(`if (__entitiesOverlap(runner, goalZone)) {`);
    expect(result).toContain(`__destroyEntity(goalZone);`);
    expect(result).toContain(`if (__time > 2) {`);
    expect(result).toContain(
      `const soundController_ambience = __createSoundController("hum", { loop: true, volume: 0.25 });`,
    );
    expect(result).toContain(`__animate();`);
  });
});
