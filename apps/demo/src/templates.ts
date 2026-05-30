import demoTemplateSource from "@7play/templates/demo";
import orbModelUrl from "./assets/models/orb.glb?url";
import pedestalModelUrl from "./assets/models/pedestal.glb?url";
import pixelFlowBeltStripUrl from "./assets/pixelflow/belt/belt-strip.png?url";
import pixelFlowBeltStripVerticalUrl from "./assets/pixelflow/belt/belt-strip-vertical.png?url";
import pixelFlowBeltTileUrl from "./assets/pixelflow/belt/belt-tile.png?url";
import pixelFlowVerticalToUpUrl from "./assets/pixelflow/belt/vertical_to_up.png?url";
import pixelFlowVerticalToUp01Url from "./assets/pixelflow/belt/vertical_to_up_01.png?url";
import pixelFlowVerticalToUp02Url from "./assets/pixelflow/belt/vertical_to_up_02.png?url";
import pixelFlowVerticalToUp03Url from "./assets/pixelflow/belt/vertical_to_up_03.png?url";
import pixelFlowVerticalToUp04Url from "./assets/pixelflow/belt/vertical_to_up_04.png?url";
import pixelFlowHorizontalToLeft01Url from "./assets/pixelflow/belt/horizontal_to_left_01.png?url";
import pixelFlowHorizontalToLeft02Url from "./assets/pixelflow/belt/horizontal_to_left_02.png?url";
import pixelFlowHorizontalToLeft03Url from "./assets/pixelflow/belt/horizontal_to_left_03.png?url";
import pixelFlowHorizontalToLeft04Url from "./assets/pixelflow/belt/horizontal_to_left_04.png?url";
import pixelFlowCornerInnerTopLeft01Url from "./assets/pixelflow/belt/corner_inner_top_left_01.png?url";
import pixelFlowCornerInnerTopLeft02Url from "./assets/pixelflow/belt/corner_inner_top_left_02.png?url";
import pixelFlowCornerInnerTopLeft03Url from "./assets/pixelflow/belt/corner_inner_top_left_03.png?url";
import pixelFlowCornerInnerTopLeft04Url from "./assets/pixelflow/belt/corner_inner_top_left_04.png?url";
import pixelFlowCornerInnerBottomRight01Url from "./assets/pixelflow/belt/corner_inner_bottom_right_01.png?url";
import pixelFlowCornerInnerBottomRight02Url from "./assets/pixelflow/belt/corner_inner_bottom_right_02.png?url";
import pixelFlowCornerInnerBottomRight03Url from "./assets/pixelflow/belt/corner_inner_bottom_right_03.png?url";
import pixelFlowCornerInnerBottomRight04Url from "./assets/pixelflow/belt/corner_inner_bottom_right_04.png?url";
import pixelFlowVerticalToDown01Url from "./assets/pixelflow/belt/vertical_to_down_01.png?url";
import pixelFlowVerticalToDown02Url from "./assets/pixelflow/belt/vertical_to_down_02.png?url";
import pixelFlowVerticalToDown03Url from "./assets/pixelflow/belt/vertical_to_down_03.png?url";
import pixelFlowVerticalToDown04Url from "./assets/pixelflow/belt/vertical_to_down_04.png?url";
import pixelFlowPropSquareUrl from "./assets/pixelflow/props/prop-square.png?url";
import pixelFlowPropSquareInsetUrl from "./assets/pixelflow/props/prop-square-inset.png?url";
import pixelFlowPropSquareRedUrl from "./assets/pixelflow/props/prop-square-red.png?url";
import pixelFlowPropSquareGreenUrl from "./assets/pixelflow/props/prop-square-green.png?url";
import pixelFlowPropSquareBlueUrl from "./assets/pixelflow/props/prop-square-blue.png?url";
import pixelFlowPropSquareYellowUrl from "./assets/pixelflow/props/prop-square-yellow.png?url";
import pixelFlowPixelRedUrl from "./assets/pixelflow/pixels/pixel-red.png?url";
import pixelFlowPixelYellowUrl from "./assets/pixelflow/pixels/pixel-yellow.png?url";
import pixelFlowPixelGreenUrl from "./assets/pixelflow/pixels/pixel-green.png?url";
import pixelFlowPixelBlueUrl from "./assets/pixelflow/pixels/pixel-blue.png?url";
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
  ["./pixelflow/belt/belt-strip.png", pixelFlowBeltStripUrl],
  ["./pixelflow/belt/belt-strip-vertical.png", pixelFlowBeltStripVerticalUrl],
  ["./pixelflow/belt/belt-tile.png", pixelFlowBeltTileUrl],
  ["./pixelflow/belt/vertical_to_up.png", pixelFlowVerticalToUpUrl],
  ["./pixelflow/belt/vertical_to_up_01.png", pixelFlowVerticalToUp01Url],
  ["./pixelflow/belt/vertical_to_up_02.png", pixelFlowVerticalToUp02Url],
  ["./pixelflow/belt/vertical_to_up_03.png", pixelFlowVerticalToUp03Url],
  ["./pixelflow/belt/vertical_to_up_04.png", pixelFlowVerticalToUp04Url],
  ["./pixelflow/belt/horizontal_to_left_01.png", pixelFlowHorizontalToLeft01Url],
  ["./pixelflow/belt/horizontal_to_left_02.png", pixelFlowHorizontalToLeft02Url],
  ["./pixelflow/belt/horizontal_to_left_03.png", pixelFlowHorizontalToLeft03Url],
  ["./pixelflow/belt/horizontal_to_left_04.png", pixelFlowHorizontalToLeft04Url],
  ["./pixelflow/belt/corner_inner_top_left_01.png", pixelFlowCornerInnerTopLeft01Url],
  ["./pixelflow/belt/corner_inner_top_left_02.png", pixelFlowCornerInnerTopLeft02Url],
  ["./pixelflow/belt/corner_inner_top_left_03.png", pixelFlowCornerInnerTopLeft03Url],
  ["./pixelflow/belt/corner_inner_top_left_04.png", pixelFlowCornerInnerTopLeft04Url],
  ["./pixelflow/belt/corner_inner_bottom_right_01.png", pixelFlowCornerInnerBottomRight01Url],
  ["./pixelflow/belt/corner_inner_bottom_right_02.png", pixelFlowCornerInnerBottomRight02Url],
  ["./pixelflow/belt/corner_inner_bottom_right_03.png", pixelFlowCornerInnerBottomRight03Url],
  ["./pixelflow/belt/corner_inner_bottom_right_04.png", pixelFlowCornerInnerBottomRight04Url],
  ["./pixelflow/belt/vertical_to_down_01.png", pixelFlowVerticalToDown01Url],
  ["./pixelflow/belt/vertical_to_down_02.png", pixelFlowVerticalToDown02Url],
  ["./pixelflow/belt/vertical_to_down_03.png", pixelFlowVerticalToDown03Url],
  ["./pixelflow/belt/vertical_to_down_04.png", pixelFlowVerticalToDown04Url],
  ["./pixelflow/props/prop-square.png", pixelFlowPropSquareUrl],
  ["./pixelflow/props/prop-square-inset.png", pixelFlowPropSquareInsetUrl],
  ["./pixelflow/props/prop-square-red.png", pixelFlowPropSquareRedUrl],
  ["./pixelflow/props/prop-square-green.png", pixelFlowPropSquareGreenUrl],
  ["./pixelflow/props/prop-square-blue.png", pixelFlowPropSquareBlueUrl],
  ["./pixelflow/props/prop-square-yellow.png", pixelFlowPropSquareYellowUrl],
  ["./pixelflow/pixels/pixel-red.png", pixelFlowPixelRedUrl],
  ["./pixelflow/pixels/pixel-yellow.png", pixelFlowPixelYellowUrl],
  ["./pixelflow/pixels/pixel-green.png", pixelFlowPixelGreenUrl],
  ["./pixelflow/pixels/pixel-blue.png", pixelFlowPixelBlueUrl],
  ["./collect.mp3", burpSoundUrl],
  ["./whiteout-worker.gltf", whiteoutWorkerModelUrl],
  ["./whiteout-worker-clips.glb", whiteoutWorkerClipsUrl],
  ["./whiteout-tree.gltf", whiteoutTreeModelUrl],
  ["./whiteout-tree-stump.gltf", whiteoutTreeStumpModelUrl],
  ["./whiteout-camp.gltf", whiteoutCampModelUrl],
  ["./whiteout-lumber.gltf", whiteoutLumberModelUrl],
] as const;

export function injectAssetUrls(src: string): string {
  let next = src;
  for (const [placeholder, assetUrl] of assetReplacements) {
    next = next.split(placeholder).join(assetUrl);
  }
  return next;
}

export const demoTemplates = demoTemplateSource as Record<string, DemoTemplate>;

export const defaultTemplateId = "whiteoutSurvivalPrototype";
