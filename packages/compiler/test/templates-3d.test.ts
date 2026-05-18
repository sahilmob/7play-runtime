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

      expect(result.html).toContain(`"bitecs":"https://esm.sh/bitecs@0.4.0"`);
      expect(result.html).toContain(`"three":"https://esm.sh/three@0.184.0"`);
      expect(result.html).toContain('<script type="module">');
      expect(result.html).toContain(
        `import { createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, destroyRuntimeEntity as __destroyRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper } from "@7play/three-runtime/runtime/core";`,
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
        expect(result.html).toContain(
          `import { Touchable, TouchState, registerTouchBlock as __registerTouchBlockHelper, registerTouchStartHandler as __registerTouchStartHandlerHelper } from "@7play/three-runtime/runtime/components/interaction";`,
        );
        expect(result.html).toContain(
          "const __registerTouchStartHandler = (entity, handler) => __registerTouchStartHandlerHelper(world, entity, handler);",
        );
        expect(result.html).toContain(
          "const __registerTouchBlock = (entity, blockStore, blockIndex) => __registerTouchBlockHelper(world, entity, blockStore, blockIndex);",
        );
        expect(result.html).toContain("addComponent(world, TouchState, collectible);");
        expect(result.html).toContain("__registerTouchStartHandler(collectible, (__event) => {");
        expect(result.html).toContain(
          "__registerTouchBlock(collectible, collectible_state.collected, collectible);",
        );
        expect(result.html).toContain(
          'const collectible_state = createStoreComponent({ collected: "ui8", taps: "f32" });',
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
          'const coverObject_state = createStoreComponent({ removed: "ui8" });',
        );
        expect(result.html).toContain("coverObject_state.removed[coverObject] = false;");
        expect(result.html).toContain(
          "if (!(coverObject_state.removed[coverObject]) && __runtime.world.time.elapsed > 1.5)",
        );
        expect(result.html).toContain("__destroyEntity(coverObject)");
        expect(result.html).toContain(
          "RuntimeFlags.visible[rewardObject] = __runtime.world.time.elapsed >= 1.5 ? 1 : 0",
        );
        expect(result.html).toContain("if (__runtime.world.time.elapsed > 2.5)");
      }

      if (templateId === "overlapZonePrototype") {
        expect(result.html).toContain(
          'const runner_state = createStoreComponent({ scored: "ui8" });',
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
          'const token_state = createStoreComponent({ placed: "ui8" });',
        );
        expect(result.html).toContain("token_state.placed[token] = false;");
        expect(result.html).toContain("addComponent(world, Draggable, token);");
        expect(result.html).toContain("addComponent(world, DragFollowPointer, token);");
        expect(result.html).toContain("__registerDragHandlers(token, {");
        expect(result.html).toContain("start: (__event) => {");
        expect(result.html).toContain("end: (__event) => {");
        expect(result.html).not.toContain("move: (__event) => {");
        expect(result.html).not.toContain("Position.x[token] = __runtime.input.pointerPosition.x");
        expect(result.html).not.toContain("Position.y[token] = __runtime.input.pointerPosition.y");
        expect(result.html).not.toContain("Position.z[token] = __runtime.input.pointerPosition.z");
        expect(result.html).toContain("if (__entitiesOverlap(token, dropZone)) {");
        expect(result.html).toContain("token_state.placed[token] = true");
        expect(result.html).toContain("Position.x[token] = Position.x[dropZone]");
        expect(result.html).toContain("Position.y[token] = Position.y[dropZone]");
        expect(result.html).toContain("Position.z[token] = Position.z[dropZone]");
      }

      if (templateId === "gatherDepositPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#dce9f2", view: "isometric" });`,
        );
        expect(result.html).not.toContain(
          'const worker_state = createStoreComponent({ dragging: "ui8" });',
        );
        expect(result.html).toContain(
          'const sourcePile_state = createStoreComponent({ stock: "f32" });',
        );
        expect(result.html).toContain(
          'const buildPad_state = createStoreComponent({ progress: "f32", goal: "f32", complete: "ui8", hovered: "ui8" });',
        );
        expect(result.html).not.toContain(
          'import { attachTransfer } from "@7play/three-runtime/runtime/transfer";',
        );
        expect(result.html).toContain("__registerOverlapWhile(sourcePile, worker, () => {");
        expect(result.html).toContain("__registerOverlapWhile(buildPad, worker, () => {");
        expect(result.html).toContain(
          "if (!(buildPad_state.complete[buildPad]) && buildPad_state.progress[buildPad] >= buildPad_state.goal[buildPad]) {",
        );
        expect(result.html).toContain("buildPad_state.complete[buildPad] = true");
        expect(result.html).toContain("unlockedStation_state.revealed[unlockedStation] = true");
        expect(result.html).toContain(
          "RuntimeFlags.visible[unlockedStation] = unlockedStation_state.revealed[unlockedStation] ? 1 : 0",
        );
      }

      if (templateId === "stockAndBuildPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#d7e4ef", view: "isometric" });`,
        );
        expect(result.html).not.toContain(
          'const carrier_state = createStoreComponent({ dragging: "ui8" });',
        );
        expect(result.html).toContain(
          'const supplyCache_state = createStoreComponent({ stock: "f32" });',
        );
        expect(result.html).toContain(
          'const beaconSite_state = createStoreComponent({ progress: "f32", goal: "f32", complete: "ui8", hovered: "ui8" });',
        );
        expect(result.html).toContain("__registerOverlapWhile(supplyCache, carrier, () => {");
        expect(result.html).toContain("__registerOverlapWhile(beaconSite, carrier, () => {");
        expect(result.html).toContain(
          "if (!(beaconSite_state.complete[beaconSite]) && beaconSite_state.progress[beaconSite] >= beaconSite_state.goal[beaconSite]) {",
        );
        expect(result.html).toContain("beaconSite_state.complete[beaconSite] = true");
        expect(result.html).toContain("finishedBeacon_state.revealed[finishedBeacon] = true");
        expect(result.html).toContain(
          "RuntimeFlags.visible[finishedBeacon] = finishedBeacon_state.revealed[finishedBeacon] ? 1 : 0",
        );
      }

      if (templateId === "dualSourceBuildPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#d8e7f1", view: "isometric" });`,
        );
        expect(result.html).not.toContain(
          'const worker_state = createStoreComponent({ dragging: "ui8" });',
        );
        expect(result.html).toContain(
          'const northPile_state = createStoreComponent({ stock: "f32" });',
        );
        expect(result.html).toContain(
          'const southPile_state = createStoreComponent({ stock: "f32" });',
        );
        expect(result.html).toContain(
          'const bridgeSite_state = createStoreComponent({ progress: "f32", goal: "f32", complete: "ui8", hovered: "ui8" });',
        );
        expect(result.html).toContain("__registerOverlapWhile(northPile, worker, () => {");
        expect(result.html).toContain("__registerOverlapWhile(southPile, worker, () => {");
        expect(result.html).toContain("__registerOverlapWhile(bridgeSite, worker, () => {");
        expect(result.html).toContain("if (DragState.active[worker]) {");
        expect(result.html).toContain(
          "if (!(bridgeSite_state.complete[bridgeSite]) && bridgeSite_state.progress[bridgeSite] >= bridgeSite_state.goal[bridgeSite]) {",
        );
        expect(result.html).toContain("bridgeSite_state.complete[bridgeSite] = true");
        expect(result.html).toContain("finishedBridge_state.revealed[finishedBridge] = true");
        expect(result.html).toContain(
          "RuntimeFlags.visible[finishedBridge] = finishedBridge_state.revealed[finishedBridge] ? 1 : 0",
        );
      }

      if (templateId === "forestRingPrototype") {
        expect(result.html).toContain("worker_state.harvestAmount[worker] = 1");
        expect(result.html).toContain("__registerOverlapWhile(campBase, worker, () => {");
        expect(result.html).toContain("= 0.7");
        expect(result.html).toContain(
          "for (let local_index = 0, local_index_count = Math.max(0, Math.floor(worker_state.carried[worker]));",
        );
        expect(result.html).toContain(
          '__reconcileRepeatedEntity(worker, ["__render:render_0", String(local_index)].join(":"), "prefab:woodBundle"',
        );
      }

      if (templateId === "twinBuildPadsPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#dbe8f2", view: "isometric" });`,
        );
        expect(result.html).toContain(`CameraFollow.target[__cameraEntity] = worker;`);
        expect(result.html).toContain(`CameraBounds.enabled[__cameraEntity] = 1;`);
        expect(result.html).toContain(`CameraBounds.minX[__cameraEntity] = -4.5;`);
        expect(result.html).toContain(`CameraBounds.maxX[__cameraEntity] = 5.5;`);
        expect(result.html).toContain(`CameraBounds.minZ[__cameraEntity] = -3.5;`);
        expect(result.html).toContain(`CameraBounds.maxZ[__cameraEntity] = 3.5;`);
        expect(result.html).toContain(
          'const depot_state = createStoreComponent({ stock: "f32" });',
        );
        expect(result.html).toContain(
          'const northSite_state = createStoreComponent({ progress: "f32", goal: "f32", complete: "ui8", hovered: "ui8" });',
        );
        expect(result.html).toContain(
          'const southSite_state = createStoreComponent({ revealed: "ui8", progress: "f32", goal: "f32", complete: "ui8", hovered: "ui8" });',
        );
        expect(result.html).toContain("__registerOverlapWhile(depot, worker, () => {");
        expect(result.html).toContain("__registerOverlapWhile(northSite, worker, () => {");
        expect(result.html).toContain("__registerOverlapWhile(southSite, worker, () => {");
        expect(result.html).toContain("northSite_state.complete[northSite] = true");
        expect(result.html).toContain("southSite_state.complete[southSite] = true");
        expect(result.html).toContain("southSite_state.revealed[southSite] = true");
        expect(result.html).toContain("northReward_state.revealed[northReward] = true");
        expect(result.html).toContain("southReward_state.revealed[southReward] = true");
        expect(result.html).toContain(
          "RuntimeFlags.visible[southSite] = southSite_state.revealed[southSite] ? 1 : 0",
        );
        expect(result.html).toContain(
          "RuntimeFlags.visible[northReward] = northReward_state.revealed[northReward] ? 1 : 0",
        );
        expect(result.html).toContain(
          "RuntimeFlags.visible[southReward] = southReward_state.revealed[southReward] ? 1 : 0",
        );
      }

      if (templateId === "campExpansionPrototype") {
        expect(result.html).toContain(
          `const __runtime = createCoreRuntime({ background: "#d7e6f1", view: "isometric" });`,
        );
        expect(result.html).toContain(`CameraFollow.target[__cameraEntity] = worker;`);
        expect(result.html).toContain(`CameraBounds.minX[__cameraEntity] = -5.8;`);
        expect(result.html).toContain(`CameraBounds.maxX[__cameraEntity] = 12.8;`);
        expect(result.html).toContain("const sawmillSite_state = createStoreComponent({");
        expect(result.html).toContain("const furnaceSite_state = createStoreComponent({");
        expect(result.html).toContain("const radioTowerSite_state = createStoreComponent({");
        expect(result.html).toContain("sawmillSite_state.unlocked[sawmillSite] = false");
        expect(result.html).toContain("furnaceSite_state.unlocked[furnaceSite] = false");
        expect(result.html).toContain("coalDepot_state.unlocked[coalDepot] = false");
        expect(result.html).toContain("radioTowerSite_state.unlocked[radioTowerSite] = false");
        expect(result.html).toContain("lumberReward_state.revealed[lumberReward] = true");
        expect(result.html).toContain("furnaceReward_state.revealed[furnaceReward] = true");
        expect(result.html).toContain("radioReward_state.revealed[radioReward] = true");
        expect(result.html).toContain(
          "RuntimeFlags.visible[lumberReward] = lumberReward_state.revealed[lumberReward] ? 1 : 0",
        );
        expect(result.html).toContain(
          "RuntimeFlags.visible[furnaceReward] = furnaceReward_state.revealed[furnaceReward] ? 1 : 0",
        );
        expect(result.html).toContain(
          "RuntimeFlags.visible[radioReward] = radioReward_state.revealed[radioReward] ? 1 : 0",
        );
      }
    });
  }
});
