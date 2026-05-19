import { ts, Node, SourceFile } from "ts-morph";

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
