import demoTemplateSource from "@7play/templates/demo";
import orbModelUrl from "./assets/models/orb.glb?url";
import pedestalModelUrl from "./assets/models/pedestal.glb?url";
import whiteoutCampModelUrl from "./assets/whiteout/camp/building_lumbermill_green.gltf?url";
import whiteoutLumberModelUrl from "./assets/whiteout/camp/resource_lumber.gltf?url";
import whiteoutWorkerClipsUrl from "./assets/whiteout/animation/UAL1_Standard.glb?url";
import whiteoutTreeStumpModelUrl from "./assets/whiteout/nature/Tree_Bare_1_A_Color1.gltf?url";
import whiteoutTreeModelUrl from "./assets/whiteout/nature/Tree_4_A_Color1.gltf?url";
import whiteoutWorkerModelUrl from "./assets/whiteout/worker/Superhero_Male_FullBody.gltf?url";
import burpSoundUrl from "./assets/sound/burp.mp3";

export type DemoTemplate = {
  title: string;
  src: string;
};

export const demoBackend = "threejs";
export const demoDocumentUri = "inmemory://model/demo.playable.sp";
export const demoLanguageId = "seven-play";

const assetReplacements: ReadonlyArray<[string, string]> = [
  ["./orb.glb", orbModelUrl],
  ["./pedestal.glb", pedestalModelUrl],
  ["./collect.mp3", burpSoundUrl],
  ["./whiteout-worker.gltf", whiteoutWorkerModelUrl],
  ["./whiteout-worker-clips.glb", whiteoutWorkerClipsUrl],
  ["./whiteout-tree.gltf", whiteoutTreeModelUrl],
  ["./whiteout-tree-stump.gltf", whiteoutTreeStumpModelUrl],
  ["./whiteout-camp.gltf", whiteoutCampModelUrl],
  ["./whiteout-lumber.gltf", whiteoutLumberModelUrl],
] as const;

function injectAssetUrls(src: string): string {
  let next = src;
  for (const [placeholder, assetUrl] of assetReplacements) {
    next = next.split(placeholder).join(assetUrl);
  }
  return next;
}

export const demoTemplates = Object.fromEntries(
  Object.entries(demoTemplateSource).map(([templateId, template]) => [
    templateId,
    {
      ...template,
      src: injectAssetUrls(template.src),
    },
  ]),
) as Record<string, DemoTemplate>;

export const defaultTemplateId = "whiteoutSurvivalPrototype";
