import { Project, SourceFile, ts } from "ts-morph";
import path from "node:path";

import {
  buildSyntheticDeclarativeModule,
  remapSyntheticDiagnostics,
  resolveSyntheticDeclarativeFilePath,
} from "@/native-view";

export const collectNativeDeclarativeDiagnostics = (
  project: Project,
  sourceFile: SourceFile,
  runtimeTypesPath: string,
): ts.Diagnostic[] => {
  const { text, mappings } = buildSyntheticDeclarativeModule(sourceFile, {
    runtimeTypesModuleSpecifier: resolveRuntimeTypesModuleSpecifier(runtimeTypesPath),
  });
  if (!text) {
    return [];
  }

  const syntheticFilePath = resolveSyntheticDeclarativeFilePath(runtimeTypesPath);
  const syntheticFile = project.createSourceFile(syntheticFilePath, text, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  return remapSyntheticDiagnostics(
    project
      .getPreEmitDiagnostics()
      .map((diagnostic) => diagnostic.compilerObject)
      .filter((diagnostic) => diagnostic.file?.fileName === syntheticFile.getFilePath()),
    mappings,
  );
};

function resolveRuntimeTypesModuleSpecifier(runtimeTypesPath: string): string {
  const fileName = path.basename(runtimeTypesPath);
  if (fileName === "runtime-types.d.mts") {
    return "./runtime-types.d.mts";
  }
  if (fileName === "runtime-types.mjs") {
    return "./runtime-types.mjs";
  }
  return "./runtime-types";
}
