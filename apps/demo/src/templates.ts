import twoDTemplates from "@7play/templates/demo";
import threeDTemplateSource from "@7play/templates/demo-3d";
import orbModelUrl from "./assets/models/orb.glb?url";
import pedestalModelUrl from "./assets/models/pedestal.glb?url";
import whiteoutCampModelUrl from "./assets/whiteout/camp/building_lumbermill_green.gltf?url";
import whiteoutLumberModelUrl from "./assets/whiteout/camp/resource_lumber.gltf?url";
import whiteoutWorkerClipsUrl from "./assets/whiteout/animation/UAL1_Standard.glb?url";
import whiteoutTreeStumpModelUrl from "./assets/whiteout/nature/Tree_Bare_1_A_Color1.gltf?url";
import whiteoutTreeModelUrl from "./assets/whiteout/nature/Tree_4_A_Color1.gltf?url";
import whiteoutWorkerModelUrl from "./assets/whiteout/worker/Superhero_Male_FullBody.gltf?url";
import burpSoundUrl from "./assets/sound/burp.mp3";
import humSoundUrl from "./assets/sound/OtherworldlyFoe.mp3";

export type DemoMode = "2d" | "3d";

type DemoTemplate = {
  title: string;
  src: string;
};

type DemoTemplateGroup = {
  backend: "kaplay" | "threejs";
  documentUri: string;
  languageId: "seven-play-2d" | "seven-play-3d";
  templates: Record<string, DemoTemplate>;
};

const assetReplacements: ReadonlyArray<[string, string]> = [
  ["./orb.glb", orbModelUrl],
  ["./pedestal.glb", pedestalModelUrl],
  ["./collect.mp3", burpSoundUrl],
  ["./hum.mp3", humSoundUrl],
  ["./whiteout-worker.gltf", whiteoutWorkerModelUrl],
  ["./whiteout-worker-clips.glb", whiteoutWorkerClipsUrl],
  ["./whiteout-tree.gltf", whiteoutTreeModelUrl],
  ["./whiteout-tree-stump.gltf", whiteoutTreeStumpModelUrl],
  ["./whiteout-camp.gltf", whiteoutCampModelUrl],
  ["./whiteout-lumber.gltf", whiteoutLumberModelUrl],
];

function injectAssetUrls(src: string): string {
  let next = src;
  for (const [placeholder, assetUrl] of assetReplacements) {
    next = next.split(placeholder).join(assetUrl);
  }
  return next;
}

const threeDTemplates = Object.fromEntries(
  Object.entries(threeDTemplateSource).map(([templateId, template]) => [
    templateId,
    {
      ...template,
      src: injectAssetUrls(template.src),
    },
  ]),
) as Record<string, DemoTemplate>;

export const demoTemplateGroups: Record<DemoMode, DemoTemplateGroup> = {
  "2d": {
    backend: "kaplay",
    documentUri: "inmemory://model/demo.sp2",
    languageId: "seven-play-2d",
    templates: twoDTemplates,
  },
  "3d": {
    backend: "threejs",
    documentUri: "inmemory://model/demo.sp3",
    languageId: "seven-play-3d",
    templates: threeDTemplates,
  },
};

export const defaultTemplateIds: Record<DemoMode, string> = {
  "2d": "firstGame",
  "3d": "tapCollectPrototype",
};
