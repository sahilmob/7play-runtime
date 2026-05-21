import type { SevenPlayTsCompileOptions } from "@7play/ts-frontend";

export type CompilerBackend = SevenPlayTsCompileOptions["backend"];

export type BundleJsToHtmlInput = {
  backend?: CompilerBackend;
  htmlTemplate: string;
  jsSource: string;
};

export type BuildOutputFile = {
  text?: string;
  contents?: Uint8Array;
};

export type BuildResult = {
  outputFiles?: BuildOutputFile[];
  errors?: unknown[];
  warnings?: unknown[];
};

export type BundleJsToHtml = (input: BundleJsToHtmlInput) => Promise<string> | string;

export type CompileOptions = {
  backend?: CompilerBackend;
  bundleJsToHtml?: BundleJsToHtml;
  htmlTemplate?: string;
  fileName?: string;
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
