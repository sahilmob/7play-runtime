import { type SevenPlayTsCompileContext, createSevenPlayTsCompileContext } from "@/context";
import { collectNativeDeclarativeDiagnostics } from "@/validation/native";
import type { SevenPlayTsCompileOptions } from "@/types";
import { Node, ts } from "ts-morph";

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
    isObservableImplicitAnyDiagnostic(context, diagnostic) ||
    isObservableMemberStructuralDiagnostic(context, diagnostic)
  );
}

function isObservableImplicitAnyDiagnostic(
  context: SevenPlayTsCompileContext,
  diagnostic: ts.Diagnostic,
): boolean {
  if (
    diagnostic.code !== 7006 ||
    !diagnostic.file ||
    diagnostic.start == null ||
    diagnostic.length == null
  ) {
    return false;
  }

  const sourceFile = context.project.getSourceFile(diagnostic.file.fileName);
  if (!sourceFile) {
    return false;
  }

  const parameterName = /^Parameter '(.+)' implicitly has an 'any' type\./u.exec(
    String(diagnostic.messageText),
  )?.[1];
  const diagnosticEnd = diagnostic.start + diagnostic.length;
  const matchingParameter = sourceFile
    .getDescendants()
    .find(
      (node) =>
        Node.isParameterDeclaration(node) &&
        (!parameterName || node.getName() === parameterName) &&
        node.getStart() >= diagnostic.start! &&
        node.getEnd() <= diagnosticEnd,
    );
  if (!matchingParameter) {
    return false;
  }

  return isObservableCallbackParameter(matchingParameter);
}

function isObservableMemberStructuralDiagnostic(
  _context: SevenPlayTsCompileContext,
  diagnostic: ts.Diagnostic,
): boolean {
  const messageText = String(diagnostic.messageText);
  return (
    (diagnostic.code === 2339 || diagnostic.code === 2551) &&
    (messageText.includes(`Property 'subscribe' does not exist`) ||
      messageText.includes(`Property 'pipe' does not exist`))
  );
}

function isObservableCallbackParameter(node: Node): boolean {
  if (!Node.isParameterDeclaration(node)) {
    return false;
  }

  const callback = node.getParent();
  if (!callback || (!Node.isArrowFunction(callback) && !Node.isFunctionExpression(callback))) {
    return false;
  }

  const callbackArgument = callback.getParent();
  if (!callbackArgument || !Node.isCallExpression(callbackArgument)) {
    return false;
  }

  const callee = callbackArgument.getExpression();
  if (Node.isPropertyAccessExpression(callee)) {
    return callee.getName() === "subscribe";
  }

  if (!Node.isIdentifier(callee)) {
    return false;
  }

  return OBSERVABLE_CALLBACK_HELPERS.has(callee.getText());
}

const OBSERVABLE_CALLBACK_HELPERS = new Set(["filter", "map", "tap"]);
