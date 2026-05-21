import { ts, Node, SourceFile } from "ts-morph";

type DiagnosticCtx = {
  diagnostics: ts.Diagnostic[];
  sourceFile: SourceFile;
};

type PushDiagnosticOptions = {
  category?: ts.DiagnosticCategory;
  code?: number;
};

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
  ctx: DiagnosticCtx,
  node: Node,
  messageText: string,
  options: PushDiagnosticOptions = {},
): void {
  ctx.diagnostics.push(
    createDiagnostic(
      ctx.sourceFile,
      node,
      options.category ?? ts.DiagnosticCategory.Error,
      options.code ?? 1000,
      messageText,
    ),
  );
}
