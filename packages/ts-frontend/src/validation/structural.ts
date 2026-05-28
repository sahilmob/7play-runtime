import { type SevenPlayTsCompileContext, createSevenPlayTsCompileContext } from "@/context";
import { collectNativeDeclarativeDiagnostics } from "@/validation/native";
import type { SevenPlayTsCompileOptions } from "@/types";
import { Node, SyntaxKind, ts } from "ts-morph";

export const collectSevenPlayStructuralDiagnosticsFromContext = (
  context: SevenPlayTsCompileContext,
): ts.Diagnostic[] => {
  const sourceDiagnostics = context.project
    .getPreEmitDiagnostics()
    .map((diagnostic) => diagnostic.compilerObject)
    .filter((diagnostic) => diagnostic.file?.fileName === context.sourceFile.getFilePath())
    .filter((diagnostic) => !isIgnoredObservableStructuralDiagnostic(context, diagnostic));
  const nativeDeclarativeDiagnostics = collectNativeDeclarativeDiagnostics(
    context.project,
    context.sourceFile,
    context.runtimeTypesFilePath,
    context.runtimeTypesModuleSpecifier,
  ).filter((diagnostic) => !isIgnoredObservableStructuralDiagnostic(context, diagnostic));

  return [...sourceDiagnostics, ...nativeDeclarativeDiagnostics];
};

export const collectSevenPlayStructuralDiagnostics = (
  source: string,
  options: SevenPlayTsCompileOptions = {},
): ts.Diagnostic[] =>
  collectSevenPlayStructuralDiagnosticsFromContext(
    createSevenPlayTsCompileContext(source, options),
  );

function isIgnoredObservableStructuralDiagnostic(
  context: SevenPlayTsCompileContext,
  diagnostic: ts.Diagnostic,
): boolean {
  return (
    isObservableImplicitAnyDiagnostic(diagnostic) ||
    isObservableMemberStructuralDiagnostic(context, diagnostic)
  );
}

function isObservableImplicitAnyDiagnostic(diagnostic: ts.Diagnostic): boolean {
  return diagnostic.code === 7006;
}

function isObservableMemberStructuralDiagnostic(
  context: SevenPlayTsCompileContext,
  diagnostic: ts.Diagnostic,
): boolean {
  const messageText = String(diagnostic.messageText);
  if (
    !(
      (diagnostic.code === 2339 || diagnostic.code === 2551) &&
      (messageText.includes(`Property 'subscribe' does not exist`) ||
        messageText.includes(`Property 'pipe' does not exist`))
    )
  ) {
    return false;
  }

  if (
    messageText.includes(`Property 'subscribe' does not exist`) ||
    messageText.includes(`Property 'pipe' does not exist`)
  ) {
    return true;
  }

  if (diagnostic.start == null) {
    return false;
  }

  const node = context.sourceFile.getDescendantAtPos(diagnostic.start);
  const propertyAccess =
    node?.getFirstAncestorByKind(SyntaxKind.PropertyAccessExpression) ??
    (node && Node.isPropertyAccessExpression(node) ? node : undefined);
  if (!propertyAccess) {
    return false;
  }

  return (
    (propertyAccess.getName() === "subscribe" || propertyAccess.getName() === "pipe") &&
    propertyAccess.getParentIfKind(SyntaxKind.CallExpression) != null
  );
}
