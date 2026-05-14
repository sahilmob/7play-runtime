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
        backend: "playcanvas",
      });

      expect(result.html).toContain("playcanvas");
      expect(result.html).toContain('<script type="module">');
      expect(result.html).toContain("let __time = 0;");
      expect(result.html).toContain("__time += dt;");

      if (templateId === "tapCollectPrototype") {
        expect(result.html).toContain('canvas.addEventListener("pointerdown"');
        expect(result.html).toContain("if (!__eventRaycastHitsEntity(__event, collectible))");
        expect(result.html).toContain("const collectible_state = {};");
        expect(result.html).toContain("collectible_state.collected = false;");
        expect(result.html).toContain("collectible_state.taps = 0;");
        expect(result.html).toContain("collectible.enabled = !(collectible_state.collected)");
        expect(result.html).toContain("collectible_state.collected = true");
        expect(result.html).toContain("collectible_state.taps = collectible_state.taps + 1");
        expect(result.html).toContain('__loadContainerAsset(app, "orb", "./orb.glb")');
        expect(result.html).toContain('__loadSoundAsset(app, "hum", "./hum.mp3")');
        expect(result.html).toContain('__loadSoundAsset(app, "collect", "./collect.mp3")');
        expect(result.html).toContain(
          '__createSoundController("hum", { loop: true, volume: 0.25 })',
        );
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }

      if (templateId === "timedRevealPrototype") {
        expect(result.html).toContain("const coverObject_state = {};");
        expect(result.html).toContain("coverObject_state.removed = false;");
        expect(result.html).toContain("if (!(coverObject_state.removed) && __time > 1.5)");
        expect(result.html).toContain("coverObject.destroy()");
        expect(result.html).toContain("rewardObject.enabled = __time >= 1.5");
        expect(result.html).toContain("if (__time > 2.5)");
      }

      if (templateId === "overlapZonePrototype") {
        expect(result.html).toContain("const runner_state = {};");
        expect(result.html).toContain("runner_state.scored = false;");
        expect(result.html).toContain("__entitiesOverlap(runner, goalZone)");
        expect(result.html).toContain("goalZone.destroy()");
        expect(result.html).toContain('__createSoundController("collect", { volume: 1 })');
      }
    });
  }
});
