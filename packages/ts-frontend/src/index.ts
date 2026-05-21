import path from "node:path";
import { fileURLToPath } from "node:url";
import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import type { SevenPlayTsCompileOptions } from "@/types";
import { validateProgramDeclarations } from "@/validation/program";
import { SOURCEFILE } from "@/lib/constants";
import { collectNativeDeclarativeDiagnostics } from "@/native-validation";

const packageDir = path.dirname(fileURLToPath(import.meta.url));
const runtimeTypesPath = path.resolve(packageDir, "runtime-types.ts");

export function compileSevenPlayTs(source: string, options: SevenPlayTsCompileOptions = {}) {
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    compilerOptions: {
      baseUrl: packageDir,
      paths: {
        "@/*": ["src/*"],
      },
    },
  });
  const fileName = options.fileName ?? SOURCEFILE;
  const sourceFile = project.createSourceFile(fileName, source, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });
  const validationDiagnostics: ts.Diagnostic[] = [];
  const analysis = analyzeProgram(sourceFile.getStatements());

  project.addSourceFileAtPathIfExists(runtimeTypesPath);

  validateProgramDeclarations(sourceFile.getStatements(), {
    sourceFile,
    diagnostics: validationDiagnostics,
    analysis,
  });

  const sourceDiagnostics = project
    .getPreEmitDiagnostics()
    .map((diagnostic) => diagnostic.compilerObject)
    .filter((diagnostic) => diagnostic.file?.fileName === sourceFile.getFilePath());
  const nativeDeclarativeDiagnostics = collectNativeDeclarativeDiagnostics(
    project,
    sourceFile,
    runtimeTypesPath,
  );
  const diagnostics = [
    ...sourceDiagnostics,
    ...nativeDeclarativeDiagnostics,
    ...validationDiagnostics,
  ];

  const hasErrors = diagnostics.some(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );

  return {
    diagnostics,
    code: hasErrors ? "" : source,
  };
}

export function createSevenPlayTsCompiler() {
  return {
    compile(source: string, options: SevenPlayTsCompileOptions) {
      return compileSevenPlayTs(source, options);
    },
  };
}

export type {
  SevenPlayTsCompileOptions,
  SevenPlayTsCompileResult,
  SevenPlayTsCompiler,
} from "./types";
