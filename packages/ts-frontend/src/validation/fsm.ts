import { pushDiagnostic } from "@/lib/diagnostics";
import { validateExpectedExpressionCategory } from "./expression";
import { ValidationCtx } from "./shared";
import { validateSystemFunctionLike } from "./system";
import { Expression, Node, ObjectLiteralExpression } from "ts-morph";

export const validateStateMachineObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  const fsmPath = `${entityName}.fsm`;
  const statesInitializer = getPropertyInitializer(initializer, "states");
  const stateNames = collectStateNames(entityName, statesInitializer, ctx);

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
        validateExpectedExpressionCategory(fsmPath, "initial", value, "string", ctx, {
          currentEntityName: entityName,
        });
        validateInitialState(entityName, value, stateNames, ctx);
        break;
      case "states":
        validateExpectedExpressionCategory(fsmPath, key, value, "structured", ctx, {
          currentEntityName: entityName,
        });
        validateStatesObject(entityName, value, stateNames, ctx);
        break;
      case "context":
        validateExpectedExpressionCategory(fsmPath, key, value, "structured", ctx, {
          currentEntityName: entityName,
        });
        break;
      case "onEnter":
      case "onExit":
      case "onUpdate":
        validateStateMachineLifecycleMap(entityName, key, value, stateNames, ctx);
        break;
    }
  }
};

function validateInitialState(
  entityName: string,
  initializer: Expression,
  stateNames: Set<string>,
  ctx: ValidationCtx,
) {
  const stateName = getLiteralString(initializer);
  if (!stateName) {
    pushDiagnostic(
      ctx,
      initializer,
      `${entityName}.fsm.initial must be a string literal naming a declared state.`,
    );
    return;
  }
  if (stateNames.size > 0 && !stateNames.has(stateName)) {
    pushDiagnostic(
      ctx,
      initializer,
      `${entityName}.fsm.initial references unknown state "${stateName}".`,
    );
  }
}

function validateStatesObject(
  entityName: string,
  initializer: Expression,
  stateNames: Set<string>,
  ctx: ValidationCtx,
) {
  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(ctx, initializer, `${entityName}.fsm.states must be an object literal.`);
    return;
  }

  for (const member of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(member)) {
      continue;
    }

    const stateName = member.getName();
    const transitions = member.getInitializer();
    if (!transitions || !Node.isObjectLiteralExpression(transitions)) {
      pushDiagnostic(
        ctx,
        member,
        `${entityName}.fsm.states.${stateName} must be an object literal mapping events to target states.`,
      );
      continue;
    }

    validateStateTransitions(entityName, stateName, transitions, stateNames, ctx);
  }
}

function validateStateTransitions(
  entityName: string,
  stateName: string,
  transitions: ObjectLiteralExpression,
  stateNames: Set<string>,
  ctx: ValidationCtx,
) {
  for (const member of transitions.getProperties()) {
    if (!Node.isPropertyAssignment(member)) {
      continue;
    }

    const transitionTarget = member.getInitializer();
    if (!transitionTarget) {
      continue;
    }

    const targetName = getLiteralString(transitionTarget);
    if (!targetName) {
      pushDiagnostic(
        ctx,
        transitionTarget,
        `${entityName}.fsm.states.${stateName}.${member.getName()} must be a string literal naming a declared target state.`,
      );
      continue;
    }

    if (!stateNames.has(targetName)) {
      pushDiagnostic(
        ctx,
        transitionTarget,
        `${entityName}.fsm.states.${stateName}.${member.getName()} references unknown state "${targetName}".`,
      );
    }
  }
}

function validateStateMachineLifecycleMap(
  entityName: string,
  lifecycleName: "onEnter" | "onExit" | "onUpdate",
  initializer: Expression,
  stateNames: Set<string>,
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
    if (!Node.isMethodDeclaration(member) && !Node.isPropertyAssignment(member)) {
      continue;
    }

    const stateName = member.getName();
    if (stateNames.size > 0 && !stateNames.has(stateName)) {
      pushDiagnostic(
        ctx,
        member.getNameNode(),
        `${entityName}.fsm.${lifecycleName}.${stateName} references unknown state "${stateName}".`,
      );
    }

    if (Node.isMethodDeclaration(member)) {
      validateSystemFunctionLike(
        `${entityName}.fsm.${lifecycleName}.${stateName}`,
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
        `${entityName}.fsm.${lifecycleName}.${stateName} must be a function with signature (self, world).`,
      );
      continue;
    }

    validateSystemFunctionLike(
      `${entityName}.fsm.${lifecycleName}.${stateName}`,
      handler,
      ctx,
      entityName,
    );
  }
}

function collectStateNames(
  entityName: string,
  initializer: Expression | undefined,
  ctx: ValidationCtx,
): Set<string> {
  const stateNames = new Set<string>();
  if (!initializer) {
    return stateNames;
  }
  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(ctx, initializer, `${entityName}.fsm.states must be an object literal.`);
    return stateNames;
  }

  for (const member of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(member)) {
      continue;
    }
    stateNames.add(member.getName());
  }

  return stateNames;
}

function getPropertyInitializer(
  initializer: ObjectLiteralExpression,
  propertyName: string,
): Expression | undefined {
  const property = initializer.getProperty(propertyName);
  return property && Node.isPropertyAssignment(property)
    ? (property.getInitializer() ?? undefined)
    : undefined;
}

function getLiteralString(expression: Expression): string | undefined {
  if (Node.isStringLiteral(expression) || Node.isNoSubstitutionTemplateLiteral(expression)) {
    return expression.getLiteralText();
  }
  return undefined;
}
