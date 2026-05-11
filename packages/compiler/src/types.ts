import type { GenerationBackendKind } from "@7play/language";

export type BundleJsToHtmlInput = {
  backend?: GenerationBackendKind;
  htmlTemplate: string;
  jsSource: string;
};

export type BuildOutputFile = {
  text: string;
};

export type BuildResult = {
  outputFiles?: BuildOutputFile[];
};

export type BundleJsToHtml = (input: BundleJsToHtmlInput) => Promise<string> | string;

export type CompileOptions = {
  backend?: GenerationBackendKind;
  bundleJsToHtml?: BundleJsToHtml;
  htmlTemplate?: string;
};

export type PublicCompileOptions = Pick<CompileOptions, "backend" | "htmlTemplate">;

export const DEFAULT_HTML_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>7play Runtime</title>
  </head>
  <body></body>
</html>`;
