import fs from "node:fs";
import path from "node:path";
import type * as tsserver from "typescript";

import { compileSevenPlayTs } from "@7play/ts-frontend";
import {
  getSevenPlaySyntheticCompletionsAtPosition,
  getSevenPlaySyntheticQuickInfoAtPosition,
} from "./service";

const DEFAULT_EXTENSIONS = [".sp", ".sp2", ".sp3"];
const DEFAULT_EXCLUDED_DIRECTORIES = new Set([".git", ".turbo", "dist", "node_modules", "out"]);

export type SevenPlayPluginConfig = {
  excludeDirectories?: string[];
  extensions?: string[];
};

export const isSevenPlayFile = (
  fileName: string,
  extensions: readonly string[] = DEFAULT_EXTENSIONS,
) => extensions.some((extension) => fileName.endsWith(extension));

export const init = (modules: { typescript: typeof tsserver }): tsserver.server.PluginModule => {
  const ts = modules.typescript;

  return {
    create(info) {
      const extensions = normalizeExtensions(info.config?.extensions);
      const languageService = info.languageService;
      const proxy = Object.create(null) as tsserver.LanguageService;

      for (const key of Object.keys(languageService) as Array<keyof tsserver.LanguageService>) {
        const value = languageService[key];
        (proxy as unknown as Record<string, unknown>)[key as string] =
          typeof value === "function" ? value.bind(languageService) : value;
      }

      proxy.getSemanticDiagnostics = (fileName) => {
        const baseDiagnostics = languageService.getSemanticDiagnostics(fileName);
        if (!isSevenPlayFile(fileName, extensions)) {
          return baseDiagnostics;
        }

        return [
          ...baseDiagnostics,
          ...collectSevenPlayPluginDiagnostics(
            fileName,
            info.languageServiceHost,
            languageService,
            ts,
          ),
        ];
      };

      proxy.getCompletionsAtPosition = (fileName, position, options) => {
        if (!isSevenPlayFile(fileName, extensions)) {
          return languageService.getCompletionsAtPosition(fileName, position, options);
        }

        const source = getSourceText(info.languageServiceHost, fileName);
        if (source == null) {
          return languageService.getCompletionsAtPosition(fileName, position, options);
        }

        return (
          getSevenPlaySyntheticCompletionsAtPosition(source, position, { fileName }) ??
          languageService.getCompletionsAtPosition(fileName, position, options)
        );
      };

      proxy.getQuickInfoAtPosition = (fileName, position) => {
        if (!isSevenPlayFile(fileName, extensions)) {
          return languageService.getQuickInfoAtPosition(fileName, position);
        }

        const source = getSourceText(info.languageServiceHost, fileName);
        if (source == null) {
          return languageService.getQuickInfoAtPosition(fileName, position);
        }

        return (
          getSevenPlaySyntheticQuickInfoAtPosition(source, position, { fileName }) ??
          languageService.getQuickInfoAtPosition(fileName, position)
        );
      };

      return proxy;
    },

    getExternalFiles(project) {
      const rootDir =
        project.getCurrentDirectory?.() ??
        path.dirname(project.getProjectName?.() ?? process.cwd());
      const config = getProjectPluginConfig(project);
      const extensions = normalizeExtensions(config.extensions);
      const excludedDirectories = new Set([
        ...DEFAULT_EXCLUDED_DIRECTORIES,
        ...(config.excludeDirectories ?? []),
      ]);

      return discoverSevenPlayFiles(rootDir, extensions, excludedDirectories);
    },
  };
};

const collectSevenPlayPluginDiagnostics = (
  fileName: string,
  host: tsserver.LanguageServiceHost,
  languageService: tsserver.LanguageService,
  _ts: typeof tsserver,
): tsserver.Diagnostic[] => {
  const source = getSourceText(host, fileName);
  if (source == null) {
    return [];
  }
  const result = compileSevenPlayTs(source, { fileName });
  const programFile = languageService.getProgram()?.getSourceFile(fileName);

  return result.diagnostics.map((diagnostic) => ({
    ...diagnostic,
    file: programFile ?? (diagnostic.file as tsserver.SourceFile | undefined),
    source: diagnostic.source ?? "7play",
    category: diagnostic.category as tsserver.DiagnosticCategory,
  }));
};

const getProjectPluginConfig = (project: tsserver.server.Project): SevenPlayPluginConfig => {
  const compilerOptions = project.getCompilerOptions();
  const plugins = Array.isArray(compilerOptions.plugins) ? compilerOptions.plugins : [];
  const pluginConfig = plugins.find(
    (plugin): plugin is SevenPlayPluginConfig & { name: string } =>
      typeof plugin === "object" &&
      plugin !== null &&
      "name" in plugin &&
      plugin.name === "@7play/language-service",
  );

  return pluginConfig ?? {};
};

const getSourceText = (host: tsserver.LanguageServiceHost, fileName: string): string | null => {
  const snapshot = host.getScriptSnapshot(fileName);
  if (!snapshot) {
    return null;
  }

  return snapshot.getText(0, snapshot.getLength());
};

const normalizeExtensions = (extensions: string[] | undefined) =>
  extensions?.length ? extensions : DEFAULT_EXTENSIONS;

const discoverSevenPlayFiles = (
  rootDir: string,
  extensions: readonly string[],
  excludedDirectories: ReadonlySet<string>,
): string[] => {
  const results: string[] = [];
  const visit = (currentDir: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (excludedDirectories.has(entry.name)) {
          continue;
        }

        visit(path.join(currentDir, entry.name));
        continue;
      }

      const filePath = path.join(currentDir, entry.name);
      if (isSevenPlayFile(filePath, extensions)) {
        results.push(filePath);
      }
    }
  };

  visit(rootDir);
  return results;
};
