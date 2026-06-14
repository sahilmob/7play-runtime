import { ts, Node, SourceFile } from "ts-morph";

import { ProgramAnalysis } from "@/types/compile-ctx";
import { PushDiagnosticOptions } from "@/types/diagnostics";

export function createDiagnostic(
  sourceFile: SourceFile,
  node: Node,
  category: ts.DiagnosticCategory,
  code: number,
  messageText: string,
): ts.DiagnosticWithLocation {
  return {
    code,
    category,
    messageText,
    start: node.getStart(),
    length: node.getWidth(),
    file: sourceFile.compilerNode,
  };
}

export function pushDiagnostic(
  ctx: ProgramAnalysis,
  node: Node,
  messageText: string,
  options: PushDiagnosticOptions = {},
): void {
  ctx.diagnostics.push(
    createDiagnostic(
      node.getSourceFile(),
      node,
      options.category ?? ts.DiagnosticCategory.Error,
      options.code ?? 1000,
      messageText,
    ),
  );
}
