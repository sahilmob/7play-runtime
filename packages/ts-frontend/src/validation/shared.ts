import { ProgramAnalysis } from "@/analysis/program";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ObjectLiteralExpression, Node, PropertyAssignment, ts, SourceFile } from "ts-morph";

export type ValidationCtx = {
  diagnostics: ts.Diagnostic[];
  sourceFile: SourceFile;
  runtimeTypes: SourceFile;
  analysis: ProgramAnalysis;
};

export const reportDuplicatePropertyAssignments = (
  objectLiteral: ObjectLiteralExpression,
  containerName: string,
  ctx: ValidationCtx,
) => {
  const seen = new Map<string, PropertyAssignment>();

  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const propertyName = property.getName();
    if (seen.has(propertyName)) {
      pushDiagnostic(
        ctx,
        property.getNameNode(),
        `${containerName} contains duplicate property "${propertyName}".`,
      );
      continue;
    }

    seen.set(propertyName, property);
  }
};

export const getEntityBindingName = (entityPath: string): string =>
  entityPath.split(".").at(-1) ?? entityPath;
