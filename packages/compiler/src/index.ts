import T from "typebox";

import { normalizeRootEntity } from "@/normalize-systems";
import { validateInput, type CompileFailure } from "@7play/core";
import { Bindings, BuildResult, BundleJsToHtmlInput, CompileOptions, GameOptions } from "@/types";
import { buildRootEntity, registerEntityBindings } from "@/entities";
import { DEFAULT_HTML_TEMPLATE, ROOT_BINDING } from "@/constants";
import {
  buildBitmapFonts,
  buildSounds,
  buildSprites,
  registerSoundControllerBindings,
} from "@/assets";
import { registerNestedEventBindings } from "@/events";

export type CompileResult = T.Static<typeof Right> | CompileFailure;
export type {
  BundleJsToHtml,
  BundleJsToHtmlInput,
  CompileOptions,
  PublicCompileOptions,
} from "@/types";
export { DEFAULT_HTML_TEMPLATE, ROOT_BINDING } from "@/constants";

const Right = T.Object({
  html: T.String(),
});

export const compile = async (
  source: unknown,
  options: CompileOptions = {},
): Promise<CompileResult> => {
  const result = validateInput(source);

  if ("errors" in result) {
    return result;
  }

  const normalizedRoot = normalizeRootEntity(result.root);
  const rootSource = buildRootSource(result.gameOptions);
  const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
  const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
  const bindings: Bindings = new Map();
  bindings.set(ROOT_BINDING, "k");
  const rootBinding = bindings.get(ROOT_BINDING)!;
  const spritesSrc = buildSprites(result.sprites, bindings);
  const soundsSrc = buildSounds(result.sounds, bindings);
  const bitmapFontsSrc = buildBitmapFonts(result.bitmapFonts, bindings);
  registerEntityBindings(normalizedRoot, bindings);
  registerNestedEventBindings(normalizedRoot, bindings);
  registerSoundControllerBindings(normalizedRoot, bindings);
  const rootEntitySrc = buildRootEntity(normalizedRoot, bindings, rootBinding);

  return {
    html: await bundleJsToHtml({
      htmlTemplate,
      jsSource: [rootSource, spritesSrc, soundsSrc, bitmapFontsSrc, rootEntitySrc].join("\n"),
    }),
  };
};

export const inlineJsIntoHtml = ({ htmlTemplate, jsSource }: BundleJsToHtmlInput) => {
  return injectScriptIntoHtml(htmlTemplate, jsSource);
};

export const getBundledJs = (result: BuildResult) => {
  const js = result.outputFiles?.[0]?.text;

  if (!js) {
    throw new Error("Failed to generate bundled JavaScript");
  }

  return js;
};

export const injectScriptIntoHtml = (htmlTemplate: string, jsSource: string) => {
  const scriptTag = `<script type="module">${jsSource}</script>`;

  if (htmlTemplate.includes("</body>")) {
    return htmlTemplate.replace("</body>", `${scriptTag}</body>`);
  }

  return `${htmlTemplate}${scriptTag}`;
};

const buildRootSource = (gameOptions: GameOptions) => {
  const rootConfig = JSON.stringify(
    gameOptions && Object.keys(gameOptions).length > 0
      ? { ...gameOptions, global: false }
      : { global: false },
  );

  return `
import kaplay from "kaplay";

const k = kaplay(${rootConfig});
`;
};
