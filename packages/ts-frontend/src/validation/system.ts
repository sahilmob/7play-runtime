import { createDiagnostic } from "@/lib/diagnostics";
import {
  ArrowFunction,
  Expression,
  FunctionExpression,
  MethodDeclaration,
  Node,
  PropertyAssignment,
  ts,
} from "ts-morph";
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
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer,
        ts.DiagnosticCategory.Error,
        1000,
        `${containerName} must be an object literal.`,
      ),
    );
    return;
  }

  const seenSystemNames = new Set<string>();

  for (const member of initializer.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      const systemName = member.getName();
      if (seenSystemNames.has(systemName)) {
        ctx.diagnostics.push(
          createDiagnostic(
            ctx.sourceFile,
            member.getNameNode(),
            ts.DiagnosticCategory.Error,
            1000,
            `${containerName} contains duplicate property "${systemName}".`,
          ),
        );
        continue;
      }
      seenSystemNames.add(systemName);
      validateSystemFunctionLike(`${containerName}.${systemName}`, member, ctx, ownerEntityPath);
      continue;
    }

    if (Node.isPropertyAssignment(member)) {
      const systemName = member.getName();
      if (seenSystemNames.has(systemName)) {
        ctx.diagnostics.push(
          createDiagnostic(
            ctx.sourceFile,
            member.getNameNode(),
            ts.DiagnosticCategory.Error,
            1000,
            `${containerName} contains duplicate property "${systemName}".`,
          ),
        );
        continue;
      }
      seenSystemNames.add(systemName);
      validateSystemPropertyAssignment(containerName, member, ctx, ownerEntityPath);
      continue;
    }

    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        member,
        ts.DiagnosticCategory.Error,
        1000,
        `${containerName} must use named functions only.`,
      ),
    );
  }
};

const validateSystemPropertyAssignment = (
  containerName: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
  ownerEntityPath: string,
) => {
  const systemName = property.getName();
  const initializer = property.getInitializer();

  if (!initializer || !isFunctionLikeSystem(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer ?? property,
        ts.DiagnosticCategory.Error,
        1000,
        `${containerName}.${systemName} must be a function.`,
      ),
    );
    return;
  }

  validateSystemFunctionLike(`${containerName}.${systemName}`, initializer, ctx, ownerEntityPath);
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
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        fn,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} cannot be async.`,
      ),
    );
  }

  if (Node.isMethodDeclaration(fn) && fn.isGenerator()) {
    hasSignatureError = true;
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        fn,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} cannot be a generator.`,
      ),
    );
  }

  if (Node.isFunctionExpression(fn) && fn.isGenerator()) {
    hasSignatureError = true;
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        fn,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} cannot be a generator.`,
      ),
    );
  }

  if (fn.getParameters().length > 0) {
    hasSignatureError = true;
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        fn.getParameters()[0],
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} cannot declare parameters.`,
      ),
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
