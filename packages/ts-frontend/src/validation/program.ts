import {
  Node,
  ObjectLiteralExpression,
  ts,
  VariableDeclarationKind,
  VariableDeclaration,
  VariableStatement,
} from "ts-morph";
import { createDiagnostic } from "@/lib/diagnostics";
import { ROOT, TOP_LEVEL_DECLARATION_IDENTIFIERS } from "@/lib/constants";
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
          ctx.diagnostics.push(
            createDiagnostic(
              ctx.sourceFile,
              node,
              ts.DiagnosticCategory.Error,
              1000,
              `${name} isn't allowed as a top level node. Allowed top level nodes are variable declarations with the following names: ${[...TOP_LEVEL_DECLARATION_IDENTIFIERS].join(", ")}.`,
            ),
          );
          continue;
        } else {
          validateTopLevelInitializer(decl, ctx);
        }
        if (name === ROOT) rootDetected = true;
      }
    } else {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          node,
          ts.DiagnosticCategory.Error,
          1000,
          `${node.getKindName()} isn't allowed as a top level node. Allowed top level nodes are variable declarations with the following names: ${[...TOP_LEVEL_DECLARATION_IDENTIFIERS].join(", ")}.`,
        ),
      );
    }
  }

  if (!rootDetected) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        ctx.sourceFile,
        ts.DiagnosticCategory.Error,
        1000,
        `Root entity is required. Declare it using const ${ROOT} = ...`,
      ),
    );
  }
};

const validateTopLevelVariableStatement = (node: VariableStatement, ctx: ValidationCtx) => {
  if (node.getDeclarationKind() !== VariableDeclarationKind.Const) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        node,
        ts.DiagnosticCategory.Error,
        1000,
        "Top level declarations must use const.",
      ),
    );
  }
};

const validateTopLevelInitializer = (node: VariableDeclaration, ctx: ValidationCtx) => {
  const name = node.getName() as TopLevelObjectNames;
  const initializer = node.getInitializer();
  if (!initializer) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        node,
        ts.DiagnosticCategory.Error,
        1000,
        `${name} must have an initializer.`,
      ),
    );
    return;
  }

  switch (name) {
    case "tutorials":
      if (!Node.isArrayLiteralExpression(initializer)) {
        ctx.diagnostics.push(
          createDiagnostic(
            ctx.sourceFile,
            node,
            ts.DiagnosticCategory.Error,
            1000,
            `${name} must be an array.`,
          ),
        );
      } else {
        // TODO
      }
      break;
    default:
      if (!Node.isObjectLiteralExpression(initializer)) {
        ctx.diagnostics.push(
          createDiagnostic(
            ctx.sourceFile,
            node,
            ts.DiagnosticCategory.Error,
            1000,
            `${name} must be an object.`,
          ),
        );
      } else {
        validateTopLevelObjectLiteralExpression(name, initializer, ctx);
      }
      break;
  }
};

const validateTopLevelObjectLiteralExpression = (
  name: TopLevelObjectNames,
  init: ObjectLiteralExpression,
  ctx: ValidationCtx,
) => {
  switch (name) {
    case "root":
      validateEntity(name, init, ctx);
      break;
  }
};

export function isTopLevelObjectName(value: string): value is TopLevelObjectNames {
  return TOP_LEVEL_DECLARATION_IDENTIFIERS.has(value as TopLevelObjectNames);
}
