import {
  generate as generateProgramSource,
  type GenerateOptions as LanguageGenerateOptions,
  type Program,
} from "@7play/language";
import {
  type BuildResult,
  type BundleJsToHtmlInput,
  type CompileOptions,
  DEFAULT_HTML_TEMPLATE,
} from "@/types";

export type CompileResult = {
  html: string;
};
export type {
  BuildResult,
  BundleJsToHtml,
  BundleJsToHtmlInput,
  CompileOptions,
  PublicCompileOptions,
} from "@/types";
export { DEFAULT_HTML_TEMPLATE } from "@/types";

export const compile = async (
  program: Program,
  options: CompileOptions & LanguageGenerateOptions = {},
): Promise<CompileResult> => {
  const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
  const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
  const jsSource = generateProgramSource(program, "", undefined, {
    backend: options.backend,
  });

  return {
    html: await bundleJsToHtml({
      backend: options.backend,
      htmlTemplate,
      jsSource,
    }),
  };
};

export const inlineJsIntoHtml = ({ backend, htmlTemplate, jsSource }: BundleJsToHtmlInput) => {
  const htmlWithRuntime = prepareHtmlForBackend(htmlTemplate, backend);
  return injectScriptIntoHtml(htmlWithRuntime, jsSource);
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

const THREEJS_IMPORT_MAP = `<script type="importmap">{"imports":{"three":"https://esm.sh/three@0.184.0","three/":"https://esm.sh/three@0.184.0/","bitecs":"https://esm.sh/bitecs@0.4.0"}}</script>`;

export function prepareHtmlForBackend(
  htmlTemplate: string,
  backend: BundleJsToHtmlInput["backend"],
): string {
  if (backend === "threejs") {
    return injectThreeJsRuntime(htmlTemplate);
  }
  return htmlTemplate;
}

function injectThreeJsRuntime(htmlTemplate: string): string {
  if (htmlTemplate.includes(THREEJS_IMPORT_MAP)) {
    return htmlTemplate;
  }

  if (htmlTemplate.includes("</head>")) {
    return htmlTemplate.replace("</head>", () => `${THREEJS_IMPORT_MAP}</head>`);
  }

  return `${THREEJS_IMPORT_MAP}${htmlTemplate}`;
}
