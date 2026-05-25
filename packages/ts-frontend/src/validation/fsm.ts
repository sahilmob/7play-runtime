import { pushDiagnostic } from "@/lib/diagnostics";
import { validateExpectedExpressionCategory } from "./expression";
import { ValidationCtx } from "./shared";
import { validateSystemFunctionLike } from "./system";
import { Expression, Node } from "ts-morph";

export const validateStateMachineObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const key = property.getName();
    const value = property.getInitializer();
    if (!value) {
      continue;
    }

    switch (key) {
      case "initial":
        validateExpectedExpressionCategory(`${entityName}.fsm`, "initial", value, "string", ctx, {
          currentEntityName: entityName,
        });
        break;
      case "states":
      case "context":
        validateExpectedExpressionCategory(`${entityName}.fsm`, key, value, "structured", ctx, {
          currentEntityName: entityName,
        });
        break;
      case "onEnter":
      case "onExit":
      case "onUpdate":
        validateStateMachineLifecycleMap(entityName, key, value, ctx);
        break;
    }
  }
};

function validateStateMachineLifecycleMap(
  entityName: string,
  lifecycleName: "onEnter" | "onExit" | "onUpdate",
  initializer: Expression,
  ctx: ValidationCtx,
) {
  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(
      ctx,
      initializer,
      `${entityName}.fsm.${lifecycleName} must be an object literal keyed by state name.`,
    );
    return;
  }

  for (const member of initializer.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      validateSystemFunctionLike(
        `${entityName}.fsm.${lifecycleName}.${member.getName()}`,
        member,
        ctx,
        entityName,
      );
      continue;
    }

    if (!Node.isPropertyAssignment(member)) {
      continue;
    }

    const handler = member.getInitializer();
    if (!handler || (!Node.isArrowFunction(handler) && !Node.isFunctionExpression(handler))) {
      pushDiagnostic(
        ctx,
        member,
        `${entityName}.fsm.${lifecycleName}.${member.getName()} must be a function with signature (self, world).`,
      );
      continue;
    }

    validateSystemFunctionLike(
      `${entityName}.fsm.${lifecycleName}.${member.getName()}`,
      handler,
      ctx,
      entityName,
    );
  }
}
