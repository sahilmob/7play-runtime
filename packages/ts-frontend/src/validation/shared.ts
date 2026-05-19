import { createDiagnostic } from "@/lib/diagnostics";
import { ValidationCtx } from "@/types";
import { ObjectLiteralExpression, Node, PropertyAssignment, ts } from "ts-morph";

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
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property.getNameNode(),
          ts.DiagnosticCategory.Error,
          1000,
          `${containerName} contains duplicate property "${propertyName}".`,
        ),
      );
      continue;
    }

    seen.set(propertyName, property);
  }
};
