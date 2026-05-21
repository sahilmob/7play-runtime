import { pushDiagnostic } from "@/lib/diagnostics";
import { ArrowFunction, Expression, FunctionExpression, MethodDeclaration, Node } from "ts-morph";
import { validateFunctionBody } from "./function-body";
import { ValidationCtx } from "./shared";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

export const validateSystemsObject = (
  containerName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  const ownerEntityPath = containerName.replace(/\.systems$/, "");
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  for (const member of initializer.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      validateSystemFunctionLike(
        `${containerName}.${member.getName()}`,
        member,
        ctx,
        ownerEntityPath,
      );
      continue;
    }

    if (Node.isPropertyAssignment(member)) {
      const systemName = member.getName();
      const entryInitializer = member.getInitializer();
      if (!entryInitializer || !isFunctionLikeSystem(entryInitializer)) {
        continue;
      }

      validateSystemFunctionLike(
        `${containerName}.${systemName}`,
        entryInitializer,
        ctx,
        ownerEntityPath,
      );
      continue;
    }
  }
};

export const validateSystemFunctionLike = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
  ownerEntityPath: string,
) => {
  let hasSignatureError = false;

  if (fn.isAsync()) {
    hasSignatureError = true;

    pushDiagnostic(
      ctx,
      fn,

      `${systemPath} cannot be async.`,
    );
  }

  if (Node.isMethodDeclaration(fn) && fn.isGenerator()) {
    hasSignatureError = true;

    pushDiagnostic(
      ctx,
      fn,

      `${systemPath} cannot be a generator.`,
    );
  }

  if (Node.isFunctionExpression(fn) && fn.isGenerator()) {
    hasSignatureError = true;

    pushDiagnostic(
      ctx,
      fn,

      `${systemPath} cannot be a generator.`,
    );
  }

  if (hasSignatureError) {
    return;
  }

  validateFunctionBody(systemPath, fn, ctx, ownerEntityPath);
};

const isFunctionLikeSystem = (
  expression: Expression,
): expression is ArrowFunction | FunctionExpression =>
  Node.isArrowFunction(expression) || Node.isFunctionExpression(expression);
