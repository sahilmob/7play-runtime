import { describe, expect, it } from "vitest";
import {
  createSevenPlayParser,
  formatDocumentDiagnostics,
  getDocumentErrorDiagnostics,
} from "@7play/language";
import templates from "@7play/templates/demo-3d";
import { compile } from "@/index";

describe("compiler/templates-3d", () => {
  const parser = createSevenPlayParser();

  for (const [templateId, template] of Object.entries(templates)) {
    it(`parses and compiles 3d demo template: ${templateId}`, async () => {
      const document = await parser.parseProgram(template.src, {
        documentUri: `memory:///${templateId}.sp3`,
        validation: true,
      });

      if (document.parseResult.parserErrors.length > 0) {
        throw new Error(document.parseResult.parserErrors.map((error) => error.message).join("\n"));
      }

      const errorDiagnostics = getDocumentErrorDiagnostics(document);
      if (errorDiagnostics.length > 0) {
        throw new Error(formatDocumentDiagnostics(document));
      }

      const result = await compile(document.parseResult.value, {
        backend: "threejs",
      });

      expect(result.html).toContain(`"bitecs":"https://esm.sh/bitecs@0.3.40"`);
      expect(result.html).toContain(`"three":"https://esm.sh/three@0.184.0"`);
      expect(result.html).toContain('<script type="module">');
      expect(result.html).toContain(
        `import { createCoreRuntime } from "@7play/three-runtime/runtime/core";`,
      );
      expect(result.html).toContain("const __runtime = createCoreRuntime({ background:");
      expect(result.html).toContain("__start();");

      if (templateId === "tapCollectPrototype") {
        expect(result.html).toContain("const __runtime = createCoreRuntime({ background:");
        expect(result.html).toContain(
          `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
        );
        expect(result.html).toContain(
          `import { attachSound } from "@7play/three-runtime/runtime/sound";`,
        );
        expect(result.html).toContain(
          `import { attachTouch } from "@7play/three-runtime/runtime/touch";`,
        );
        expect(result.html).toContain("touchHandlers: __touchHandlers,");
        expect(result.html).toContain("__touchHandlers[collectible] = (__event) => {");
        expect(result.html).toContain(
          "const collectible_state = defineComponent({ collected: Types.ui8, taps: Types.f32 });",
        );
        expect(result.html).toContain("addComponent(world, collectible_state, collectible);");
        expect(result.html).toContain("collectible_state.collected[collectible] = false;");
        expect(result.html).toContain("collectible_state.taps[collectible] = 0;");
        expect(result.html).toContain(
          "RuntimeFlags.visible[collectible] = !(collectible_state.collected[collectible]) ? 1 : 0",
        );
        expect(result.html).toContain("collectible_state.collected[collectible] = true");
        expect(result.html).toContain(
          "collectible_state.taps[collectible] = collectible_state.taps[collectible] + 1",
        );
        expect(result.html).toContain("await __loadModelAssets(__modelUrls);");
        expect(result.html).toContain("await __loadSoundAssets(__soundUrls);");
        expect(result.html).toContain(
          '__createSoundController("hum", { loop: true, volume: 0.25 })',
        );
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }

      if (templateId === "timedRevealPrototype") {
        expect(result.html).toContain(
          "const coverObject_state = defineComponent({ removed: Types.ui8 });",
        );
        expect(result.html).toContain("coverObject_state.removed[coverObject] = false;");
        expect(result.html).toContain(
          "if (!(coverObject_state.removed[coverObject]) && __runtime.time > 1.5)",
        );
        expect(result.html).toContain("__destroyEntity(coverObject)");
        expect(result.html).toContain(
          "RuntimeFlags.visible[rewardObject] = __runtime.time >= 1.5 ? 1 : 0",
        );
        expect(result.html).toContain("if (__runtime.time > 2.5)");
      }

      if (templateId === "overlapZonePrototype") {
        expect(result.html).toContain(
          "const runner_state = defineComponent({ scored: Types.ui8 });",
        );
        expect(result.html).toContain("runner_state.scored[runner] = false;");
        expect(result.html).toContain("__entitiesOverlap(runner, targetZone)");
        expect(result.html).toContain("__destroyEntity(targetZone)");
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }

      if (templateId === "dragToZonePrototype") {
        expect(result.html).toContain(
          `import { attachDrag } from "@7play/three-runtime/runtime/drag";`,
        );
        expect(result.html).toContain(
          "const token_state = defineComponent({ placed: Types.ui8 });",
        );
        expect(result.html).toContain("token_state.placed[token] = false;");
        expect(result.html).toContain("addComponent(world, Draggable, token);");
        expect(result.html).toContain("__dragStartHandlers[token] = (__event) => {");
        expect(result.html).toContain("__dragMoveHandlers[token] = (__event) => {");
        expect(result.html).toContain("__dragEndHandlers[token] = (__event) => {");
        expect(result.html).toContain(
          "__object3D(token).position.copy(__runtime.pointerPosition.clone())",
        );
        expect(result.html).toContain("if (__entitiesOverlap(token, dropZone)) {");
        expect(result.html).toContain("token_state.placed[token] = true");
        expect(result.html).toContain(
          "__object3D(token).position.copy(__object3D(dropZone).position.clone())",
        );
      }

      if (templateId === "gatherDepositPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#dce9f2", view: "isometric" });`,
        );
        expect(result.html).toContain(
          "const worker_state = defineComponent({ dragging: Types.ui8, carried: Types.f32, capacity: Types.f32 });",
        );
        expect(result.html).toContain(
          "const sourcePile_state = defineComponent({ stock: Types.f32 });",
        );
        expect(result.html).toContain(
          "const buildPad_state = defineComponent({ progress: Types.f32, goal: Types.f32, complete: Types.ui8, hovered: Types.ui8 });",
        );
        expect(result.html).toContain(
          "worker_state.carried[worker] = worker_state.carried[worker] + 1",
        );
        expect(result.html).toContain(
          "buildPad_state.progress[buildPad] = buildPad_state.progress[buildPad] + worker_state.carried[worker]",
        );
        expect(result.html).toContain("worker_state.carried[worker] = 0");
        expect(result.html).toContain("buildPad_state.complete[buildPad] = true");
      }

      if (templateId === "stockAndBuildPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#d7e4ef", view: "isometric" });`,
        );
        expect(result.html).toContain(
          "const carrier_state = defineComponent({ dragging: Types.ui8, carried: Types.f32, capacity: Types.f32 });",
        );
        expect(result.html).toContain(
          "const supplyCache_state = defineComponent({ stock: Types.f32 });",
        );
        expect(result.html).toContain(
          "const beaconSite_state = defineComponent({ progress: Types.f32, goal: Types.f32, complete: Types.ui8, hovered: Types.ui8 });",
        );
        expect(result.html).toContain(
          "carrier_state.carried[carrier] = carrier_state.carried[carrier] + 1",
        );
        expect(result.html).toContain(
          "beaconSite_state.progress[beaconSite] = beaconSite_state.progress[beaconSite] + carrier_state.carried[carrier]",
        );
        expect(result.html).toContain("carrier_state.carried[carrier] = 0");
        expect(result.html).toContain("beaconSite_state.complete[beaconSite] = true");
      }

      if (templateId === "dualSourceBuildPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#d8e7f1", view: "isometric" });`,
        );
        expect(result.html).toContain(
          "const worker_state = defineComponent({ dragging: Types.ui8, carried: Types.f32, capacity: Types.f32 });",
        );
        expect(result.html).toContain(
          "const northPile_state = defineComponent({ stock: Types.f32 });",
        );
        expect(result.html).toContain(
          "const southPile_state = defineComponent({ stock: Types.f32 });",
        );
        expect(result.html).toContain(
          "const bridgeSite_state = defineComponent({ progress: Types.f32, goal: Types.f32, complete: Types.ui8, hovered: Types.ui8 });",
        );
        expect(result.html).toContain(
          "worker_state.carried[worker] = worker_state.carried[worker] + 1",
        );
        expect(result.html).toContain(
          "bridgeSite_state.progress[bridgeSite] = bridgeSite_state.progress[bridgeSite] + worker_state.carried[worker]",
        );
        expect(result.html).toContain("worker_state.carried[worker] = 0");
        expect(result.html).toContain("bridgeSite_state.complete[bridgeSite] = true");
      }
    });
  }
});
