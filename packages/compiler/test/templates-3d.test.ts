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
      expect(result.html).toContain(`import { addComponent, addEntity, createWorld`);
      expect(result.html).toContain("let __time = 0;");
      expect(result.html).toContain("__time += __dt;");

      if (templateId === "tapCollectPrototype") {
        expect(result.html).toContain('renderer.domElement.addEventListener("pointerdown"');
        expect(result.html).toContain("if (!__eventHitsEntity(__event, collectible))");
        expect(result.html).toContain("const collectible_state = {};");
        expect(result.html).toContain("collectible_state.collected = false;");
        expect(result.html).toContain("collectible_state.taps = 0;");
        expect(result.html).toContain(
          "RuntimeFlags.visible[collectible] = !(collectible_state.collected) ? 1 : 0",
        );
        expect(result.html).toContain("collectible_state.collected = true");
        expect(result.html).toContain("collectible_state.taps = collectible_state.taps + 1");
        expect(result.html).toContain("__modelAssets[name] = await __gltfLoader.loadAsync(url)");
        expect(result.html).toContain("__soundBuffers[name] = await __audioLoader.loadAsync(url)");
        expect(result.html).toContain(
          '__createSoundController("hum", { loop: true, volume: 0.25 })',
        );
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }

      if (templateId === "timedRevealPrototype") {
        expect(result.html).toContain("const coverObject_state = {};");
        expect(result.html).toContain("coverObject_state.removed = false;");
        expect(result.html).toContain("if (!(coverObject_state.removed) && __time > 1.5)");
        expect(result.html).toContain("__destroyEntity(coverObject)");
        expect(result.html).toContain("RuntimeFlags.visible[rewardObject] = __time >= 1.5 ? 1 : 0");
        expect(result.html).toContain("if (__time > 2.5)");
      }

      if (templateId === "overlapZonePrototype") {
        expect(result.html).toContain("const runner_state = {};");
        expect(result.html).toContain("runner_state.scored = false;");
        expect(result.html).toContain("__entitiesOverlap(runner, goalZone)");
        expect(result.html).toContain("__destroyEntity(goalZone)");
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }
    });
  }
});
