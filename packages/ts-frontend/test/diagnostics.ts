import type { ts } from "ts-morph";

export const getDiagnosticSourceText = (diagnostic: ts.Diagnostic): string | null => {
  if (!diagnostic.file || diagnostic.start == null) {
    return null;
  }

  const length = diagnostic.length ?? 0;
  return diagnostic.file.text.slice(diagnostic.start, diagnostic.start + length);
};
