import T from "typebox";
import TBSchema, { ParseError } from "typebox/schema";

import { Schema } from "./schema";

type CompiledInput = T.Static<typeof Schema>;
type RootConfig = CompiledInput["root"];

export type BundleJsToHtmlInput = {
  htmlTemplate: string;
  jsSource: string;
};

export type BuildOutputFile = {
  text: string;
};

export type BuildResult = {
  outputFiles?: BuildOutputFile[];
};

export type BundleJsToHtml = (
  input: BundleJsToHtmlInput,
) => Promise<string> | string;

export type CompileOptions = {
  bundleJsToHtml?: BundleJsToHtml;
  htmlTemplate?: string;
};

export const DEFAULT_HTML_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <style>
      html,
      body {
        padding: 0;
        margin: 0;
        height: 100%;
        width: 100%;
      }
    </style>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Document</title>
  </head>
  <body>
    <canvas id="canvas"></canvas>
  </body>
</html>
`;

const Right = T.Object({
  html: T.String(),
});

const Left = T.Unsafe<ParseError>(T.Object({}));

const CompiledSchema = TBSchema.Compile(Schema);
export type CompileResult = T.Static<typeof Right> | T.Static<typeof Left>;
export type PublicCompileOptions = Pick<CompileOptions, "htmlTemplate">;

export const compile = async (
  source: unknown,
  options: CompileOptions = {},
): Promise<CompileResult> => {
  try {
    const result = CompiledSchema.Parse(source);
    const jsSource = buildRoot(result.root);
    const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
    const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;

    return {
      html: await bundleJsToHtml({
        htmlTemplate,
        jsSource,
      }),
    };
  } catch (e) {
    if (e instanceof ParseError) {
      return e;
    }

    throw e;
  }
};

export const inlineJsIntoHtml = ({
  htmlTemplate,
  jsSource,
}: BundleJsToHtmlInput) => {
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

const buildRoot = (root: RootConfig) => {
  const rootConfig = Object.keys(root).length > 0 ? JSON.stringify(root) : "";

  return `
import kaplay from "kaplay";

const k = kaplay(${rootConfig});
`;
};
