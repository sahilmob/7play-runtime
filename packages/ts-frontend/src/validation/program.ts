import {
  Node,
  ts,
  VariableDeclarationKind,
  VariableDeclaration,
  VariableStatement,
} from "ts-morph";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ROOT, TOP_LEVEL_DECLARATION_IDENTIFIERS, TUTORIALS } from "@/lib/constants";
import { TopLevelObjectNames } from "@/runtime-types";
import { validateEntity } from "./entity";
import { ValidationCtx } from "./shared";

export const validateProgramDeclarations = (nodes: Node<ts.Node>[], ctx: ValidationCtx) => {
  let rootDetected = false;
  for (const node of nodes) {
    if (Node.isVariableStatement(node)) {
      validateTopLevelVariableStatement(node, ctx);
      for (const decl of node.getDeclarations()) {
        const name = decl.getName();
        if (!isTopLevelObjectName(name)) {
          pushDiagnostic(
            ctx,
            node,
            `${name} isn't allowed as a top level node. Allowed top level nodes are variable declarations with the following names: ${[...TOP_LEVEL_DECLARATION_IDENTIFIERS].join(", ")}.`,
          );
          continue;
        }

        validateTopLevelInitializer(decl, ctx);
        if (name === ROOT) rootDetected = true;
      }
    } else {
      pushDiagnostic(
        ctx,
        node,
        `${node.getKindName()} isn't supported at the top level. Use const variable declarations only.`,
      );
    }
  }

  if (!rootDetected) {
    pushDiagnostic(
      ctx,
      ctx.sourceFile,
      `Root entity is required. Declare it using const ${ROOT} = ...`,
    );
  }
};

const validateTopLevelVariableStatement = (node: VariableStatement, ctx: ValidationCtx) => {
  if (node.getDeclarationKind() !== VariableDeclarationKind.Const) {
    pushDiagnostic(
      ctx,
      node,

      "Top level declarations must use const.",
    );
  }
};

const validateTopLevelInitializer = (node: VariableDeclaration, ctx: ValidationCtx) => {
  const name = node.getName() as TopLevelObjectNames;
  const initializer = node.getInitializer();
  if (!initializer) {
    pushDiagnostic(
      ctx,
      node,

      `${name} must have an initializer.`,
    );
    return;
  }

  if (name === TUTORIALS && !Node.isArrayLiteralExpression(initializer)) {
    pushDiagnostic(ctx, node, `${name} must be an array.`);
    return;
  }

  if (name !== ROOT) {
    return;
  }

  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(ctx, node, `${name} must be an object.`);
    return;
  }

  validateEntity(name, initializer, ctx);
};

export function isTopLevelObjectName(value: string): value is TopLevelObjectNames {
  return TOP_LEVEL_DECLARATION_IDENTIFIERS.has(value as TopLevelObjectNames);
}
