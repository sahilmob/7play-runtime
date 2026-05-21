import {
  compileSevenPlayTs,
  type SevenPlayTsCompileOptions,
  type SevenPlayTsCompileResult,
  type SevenPlayTsCompiler,
} from "@7play/ts-frontend";
import {
  type BuildResult,
  type BundleJsToHtmlInput,
  type CompileOptions,
  DEFAULT_HTML_TEMPLATE,
} from "@/types";

export type CompileResult = {
  html: string;
  diagnostics: SevenPlayTsCompileResult["diagnostics"];
  code: string;
};
export type {
  BuildResult,
  BundleJsToHtml,
  BundleJsToHtmlInput,
  CompileOptions,
  PublicCompileOptions,
} from "@/types";
export { DEFAULT_HTML_TEMPLATE } from "@/types";
export { compileSevenPlayTs };
export type { SevenPlayTsCompileOptions, SevenPlayTsCompileResult, SevenPlayTsCompiler };

export const compile = async (
  source: string,
  options: CompileOptions = {},
): Promise<CompileResult> => {
  const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
  const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
  const result = compileSevenPlayTs(source, {
    backend: options.backend,
    fileName: options.fileName,
  });

  return {
    diagnostics: result.diagnostics,
    code: result.code,
    html: await bundleJsToHtml({
      backend: options.backend,
      htmlTemplate,
      jsSource: result.code,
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
    return htmlTemplate.replace("</body>", () => `${scriptTag}</body>`);
  }

  return `${htmlTemplate}${scriptTag}`;
};
