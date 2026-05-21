import { Project, SourceFile, ts } from "ts-morph";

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
  const { text, mappings } = buildSyntheticDeclarativeModule(sourceFile);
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
