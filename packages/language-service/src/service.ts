import {
  collectSevenPlaySemanticDiagnostics,
  collectSevenPlayStructuralDiagnostics,
  RUNTIME_TYPES_SOURCE_TEXT,
  RUNTIME_TYPES_VIRTUAL_FILE_NAME,
  RUNTIME_TYPES_VIRTUAL_MODULE_SPECIFIER,
} from "@7play/ts-frontend";
import {
  buildSyntheticDeclarativeModule,
  mapSourceOffsetToSyntheticOffset,
  remapSyntheticDiagnostics,
  remapSyntheticTextSpan,
  resolveSyntheticDeclarativeFilePath,
  type SyntheticDeclarativeModule,
} from "@7play/ts-frontend/native-view";
import { GLOBAL_HELPER_NAMES, GLOBAL_HELPER_SIGNATURES } from "@7play/ts-frontend/runtime-types";
import { Project, ts } from "ts-morph";

export const DEFAULT_SEVEN_PLAY_FILE_NAME = "playable.sp";

export type SevenPlayLanguageServiceOptions = {
  fileName?: string;
};

export type SevenPlaySyntheticView = {
  fileName: string;
  project: Project;
  sourceFilePath: string;
  syntheticFilePath: string;
  syntheticModule: SyntheticDeclarativeModule;
};

type SevenPlaySyntheticLanguageServiceContext = SevenPlaySyntheticView & {
  syntheticSourceFilePath: string;
};

type InternalSevenPlayLanguageServiceOptions = SevenPlayLanguageServiceOptions & {
  preserveFunctionBodies?: boolean;
};

const DSL_GLOBAL_NAMES = new Set<string>(GLOBAL_HELPER_NAMES);
const FILTERED_COMPLETION_KINDS = new Set(["class", "enum", "interface", "module", "type"]);
const SYNTHETIC_CONTEXT_CACHE = new Map<string, SevenPlaySyntheticLanguageServiceContext | null>();

const createProject = (options: InternalSevenPlayLanguageServiceOptions = {}) => {
  const fileName = normalizeFilePath(options.fileName ?? DEFAULT_SEVEN_PLAY_FILE_NAME);
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    useInMemoryFileSystem: true,
    compilerOptions: {
      lib: ["lib.es2022.d.ts"],
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ES2022,
      types: [],
    },
  });
  const runtimeTypesPath = resolveSiblingVirtualFilePath(fileName, RUNTIME_TYPES_VIRTUAL_FILE_NAME);

  project.createSourceFile(runtimeTypesPath, RUNTIME_TYPES_SOURCE_TEXT, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  return {
    fileName,
    project,
  };
};

export const buildSevenPlaySyntheticView = (
  source: string,
  options: InternalSevenPlayLanguageServiceOptions = {},
): SevenPlaySyntheticView => {
  const { fileName, project } = createProject(options);
  const sourceFile = project.createSourceFile(fileName, source, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });
  const syntheticModule = buildSyntheticDeclarativeModule(sourceFile, {
    preserveFunctionBodies: options.preserveFunctionBodies ?? false,
    runtimeTypesModuleSpecifier: RUNTIME_TYPES_VIRTUAL_MODULE_SPECIFIER,
  });
  const syntheticFilePath = resolveSyntheticDeclarativeFilePath(fileName);

  return {
    fileName,
    project,
    sourceFilePath: sourceFile.getFilePath(),
    syntheticFilePath,
    syntheticModule,
  };
};

const createSevenPlaySyntheticLanguageServiceContext = (
  source: string,
  options: InternalSevenPlayLanguageServiceOptions = {},
): SevenPlaySyntheticLanguageServiceContext | null => {
  const cacheKey = JSON.stringify({
    source,
    fileName: normalizeFilePath(options.fileName ?? DEFAULT_SEVEN_PLAY_FILE_NAME),
    preserveFunctionBodies: options.preserveFunctionBodies ?? false,
  });
  const cached = SYNTHETIC_CONTEXT_CACHE.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const view = buildSevenPlaySyntheticView(source, options);
  if (!view.syntheticModule.text) {
    SYNTHETIC_CONTEXT_CACHE.set(cacheKey, null);
    return null;
  }

  const syntheticSourceFile = view.project.createSourceFile(
    view.syntheticFilePath,
    view.syntheticModule.text,
    {
      scriptKind: ts.ScriptKind.TS,
      overwrite: true,
    },
  );

  const context = {
    ...view,
    syntheticSourceFilePath: syntheticSourceFile.getFilePath(),
  };

  SYNTHETIC_CONTEXT_CACHE.clear();
  SYNTHETIC_CONTEXT_CACHE.set(cacheKey, context);

  return context;
};

export const collectSevenPlayNativeTypeDiagnostics = (
  source: string,
  options: SevenPlayLanguageServiceOptions = {},
): ts.Diagnostic[] => {
  const context = createSevenPlaySyntheticLanguageServiceContext(source, options);
  if (!context) {
    return [];
  }

  const diagnostics = context.project
    .getPreEmitDiagnostics()
    .map((diagnostic) => diagnostic.compilerObject)
    .filter((diagnostic) => diagnostic.file?.fileName === context.syntheticSourceFilePath);

  return remapSyntheticDiagnostics(diagnostics, context.syntheticModule.mappings);
};

export const collectSevenPlayDiagnostics = (
  source: string,
  options: SevenPlayLanguageServiceOptions = {},
): ts.Diagnostic[] => [
  ...collectSevenPlayStructuralDiagnostics(source, options),
  ...collectSevenPlaySemanticDiagnostics(source, options),
];

export const getSevenPlaySyntheticCompletionsAtPosition = (
  source: string,
  position: number,
  options: SevenPlayLanguageServiceOptions = {},
): ts.WithMetadata<ts.CompletionInfo> | undefined => {
  const context = createSevenPlaySyntheticLanguageServiceContext(source, {
    ...options,
    preserveFunctionBodies: true,
  });
  if (!context) {
    return undefined;
  }

  const syntheticPosition = mapSourceOffsetToSyntheticOffset(
    context.syntheticModule.mappings,
    position,
    context.sourceFilePath,
  );
  if (syntheticPosition == null) {
    return undefined;
  }

  const completions = context.project
    .getLanguageService()
    .compilerObject.getCompletionsAtPosition(
      context.syntheticSourceFilePath,
      syntheticPosition,
      undefined,
    );
  if (!completions) {
    return undefined;
  }

  return {
    ...completions,
    entries: rankSevenPlayCompletions(completions.entries, source, position),
  };
};

export const getSevenPlaySyntheticQuickInfoAtPosition = (
  source: string,
  position: number,
  options: SevenPlayLanguageServiceOptions = {},
): ts.QuickInfo | undefined => {
  const context = createSevenPlaySyntheticLanguageServiceContext(source, {
    ...options,
    preserveFunctionBodies: true,
  });
  if (!context) {
    return undefined;
  }

  const syntheticPosition = mapSourceOffsetToSyntheticOffset(
    context.syntheticModule.mappings,
    position,
    context.sourceFilePath,
  );
  if (syntheticPosition == null) {
    return undefined;
  }

  const quickInfo = context.project
    .getLanguageService()
    .compilerObject.getQuickInfoAtPosition(context.syntheticSourceFilePath, syntheticPosition);
  if (quickInfo) {
    const remappedTextSpan = remapSyntheticTextSpan(
      context.syntheticModule.mappings,
      quickInfo.textSpan.start,
      quickInfo.textSpan.length,
    );

    const remappedQuickInfo = {
      ...quickInfo,
      textSpan: remappedTextSpan ?? quickInfo.textSpan,
    };
    if (!isUnresolvedQuickInfo(remappedQuickInfo)) {
      return remappedQuickInfo;
    }
  }

  return getFallbackSevenPlayQuickInfo(source, position);
};

const rankSevenPlayCompletions = (
  entries: readonly ts.CompletionEntry[],
  source: string,
  position: number,
) => {
  const prefix = getIdentifierPrefixAt(source, position);

  return entries
    .filter((entry) => !FILTERED_COMPLETION_KINDS.has(entry.kind))
    .filter((entry) => {
      if (!prefix || !isLowercaseIdentifierPrefix(prefix)) {
        return true;
      }

      return !startsWithUppercase(entry.name);
    })
    .map((entry) => ({
      ...entry,
      sortText: `${completionBucket(entry, prefix)}:${entry.sortText}:${entry.name}`,
    }))
    .sort((left, right) => left.sortText.localeCompare(right.sortText));
};

const completionBucket = (entry: ts.CompletionEntry, prefix: string) => {
  const isDsl = DSL_GLOBAL_NAMES.has(entry.name);
  const matchesPrefix = !prefix || entry.name.startsWith(prefix);

  if (isDsl && matchesPrefix) {
    return "00";
  }
  if (matchesPrefix) {
    return "01";
  }
  if (isDsl) {
    return "02";
  }
  if (entry.kind === "keyword") {
    return "03";
  }
  return "09";
};

const getFallbackSevenPlayQuickInfo = (
  source: string,
  position: number,
): ts.QuickInfo | undefined => {
  const identifierSpan = getIdentifierSpanAt(source, position);
  if (!identifierSpan) {
    return undefined;
  }

  const prefix = source.slice(identifierSpan.start, identifierSpan.start + identifierSpan.length);
  const matches = Object.entries(GLOBAL_HELPER_SIGNATURES).filter(([name]) =>
    name.startsWith(prefix),
  );
  if (matches.length !== 1) {
    return undefined;
  }

  return {
    kind: ts.ScriptElementKind.functionElement,
    kindModifiers: "",
    textSpan: identifierSpan,
    displayParts: [{ kind: "text", text: String(matches[0][1]) }],
    documentation: [],
  };
};

const getIdentifierPrefixAt = (source: string, position: number) => {
  const safePosition = Math.max(0, Math.min(position, source.length));
  const left = source.slice(0, safePosition);
  const match = /[$A-Z_a-z][\w$]*$/u.exec(left);
  return match?.[0] ?? "";
};

const getIdentifierSpanAt = (source: string, position: number): ts.TextSpan | undefined => {
  const safePosition = Math.max(0, Math.min(position, source.length));
  const left = source.slice(0, safePosition);
  const right = source.slice(safePosition);
  const leftMatch = /[$A-Z_a-z][\w$]*$/u.exec(left);
  const rightMatch = /^[\w$]*/u.exec(right);
  if (!leftMatch) {
    return undefined;
  }

  const start = safePosition - leftMatch[0].length;
  const length = leftMatch[0].length + (rightMatch?.[0].length ?? 0);
  return { start, length };
};

const isLowercaseIdentifierPrefix = (value: string) => /^[a-z_$]/u.test(value);

const startsWithUppercase = (value: string) => /^[A-Z]/u.test(value);

const isUnresolvedQuickInfo = (quickInfo: ts.QuickInfo) => {
  const signature =
    quickInfo.displayParts
      ?.map((part) => part.text)
      .join("")
      .trim() ?? "";
  return signature === "" || signature === "any";
};

function normalizeFilePath(fileName: string): string {
  const trimmed = fileName.trim();
  const schemeMatch = /^([a-zA-Z][a-zA-Z\d+\-.]*):\/\/(.*)$/u.exec(trimmed);

  if (!schemeMatch) {
    return trimmed;
  }

  const [, , rest] = schemeMatch;
  const normalizedRest = rest.replace(/\\/gu, "/").replace(/^\/+/u, "");

  return `/${normalizedRest}`;
}

function resolveSiblingVirtualFilePath(filePath: string, siblingFileName: string): string {
  const unixIndex = filePath.lastIndexOf("/");
  const windowsIndex = filePath.lastIndexOf("\\");
  const separatorIndex = Math.max(unixIndex, windowsIndex);

  if (separatorIndex === -1) {
    return siblingFileName;
  }

  return `${filePath.slice(0, separatorIndex + 1)}${siblingFileName}`;
}
