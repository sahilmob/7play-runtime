import { pushDiagnostic } from "@/lib/diagnostics";
import { Expression, Node, ObjectLiteralExpression } from "ts-morph";
import { EntityKeys } from "@/runtime-types";
import { ENTITY_KEY_SET, ROOT } from "@/lib/constants";
import { resolveCollectionTargetEntityName } from "@/shared/collection-target";
import { ValidationCtx } from "./shared";
import { validateCollectionMappedObject } from "./component";
import { validateStateMachineObject } from "./fsm";
import { validateSystemsObject } from "./system";

export const validateEntity = (name: string, init: ObjectLiteralExpression, ctx: ValidationCtx) => {
  for (const property of init.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const key = property.getName() as EntityKeys;
    if (!ENTITY_KEY_SET.has(key)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer) {
      continue;
    }

    switch (key) {
      case "onStart":
        validateSystemsObject(`${name}.onStart`, initializer, ctx);
        break;
      case "onUpdate":
        validateSystemsObject(`${name}.onUpdate`, initializer, ctx);
        break;
      case "fsm":
        validateStateMachineObject(name, initializer, ctx);
        break;
      case "children":
        validateChildrenObject(name, initializer, ctx);
        break;
    }
  }
};

const validateChildrenObject = (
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

    const childName = property.getName();
    if (childName === ROOT) {
      pushDiagnostic(
        ctx,
        property.getNameNode(),

        `'${ROOT}' is reserved for the implicit program root entity and cannot be used as a child name.`,
      );
    }
    const childInitializer = property.getInitializer();
    if (!childInitializer) {
      continue;
    }

    if (Node.isObjectLiteralExpression(childInitializer)) {
      validateEntity(`${entityName}.children.${childName}`, childInitializer, ctx);
      continue;
    }
    if (Node.isCallExpression(childInitializer)) {
      validateCollectionChild(`${entityName}.children.${childName}`, childInitializer, ctx);
    }
  }
};

function validateCollectionChild(
  surfacePath: string,
  initializer: import("ts-morph").CallExpression,
  ctx: ValidationCtx,
) {
  if (
    !Node.isIdentifier(initializer.getExpression()) ||
    initializer.getExpression().getText() !== "collection"
  ) {
    return;
  }

  const [targetArg, optionsArg] = initializer.getArguments();
  const targetName =
    targetArg && Node.isExpression(targetArg)
      ? resolveCollectionTargetEntityName(targetArg)
      : undefined;
  if (!targetName || !optionsArg || !Node.isObjectLiteralExpression(optionsArg)) {
    return;
  }

  const fromProperty = optionsArg
    .getProperties()
    .find(
      (property): property is import("ts-morph").PropertyAssignment =>
        Node.isPropertyAssignment(property) && property.getName() === "from",
    );
  const fromInitializer = fromProperty?.getInitializer();
  if (!fromInitializer || !Node.isCallExpression(fromInitializer)) {
    return;
  }
  if (
    !Node.isIdentifier(fromInitializer.getExpression()) ||
    fromInitializer.getExpression().getText() !== "map"
  ) {
    return;
  }

  const mapperArg = fromInitializer.getArguments()[1];
  const mappedObject =
    mapperArg && Node.isExpression(mapperArg) ? getReturnedObjectLiteral(mapperArg) : undefined;
  if (!mappedObject) {
    return;
  }

  validateCollectionMappedObject(surfacePath, mappedObject, ctx, ROOT, targetName, {
    stateFields: new Map(ctx.analysis.prefabStateFieldsByName.get(targetName) ?? []),
    fsmContextFields: new Map(ctx.analysis.prefabFsmContextFieldsByName.get(targetName) ?? []),
    componentFields: new Map(ctx.analysis.prefabComponentFieldsByName.get(targetName) ?? []),
  });
}

function getReturnedObjectLiteral(expression: Expression): ObjectLiteralExpression | undefined {
  if (Node.isArrowFunction(expression) || Node.isFunctionExpression(expression)) {
    const body = expression.getBody();
    if (Node.isObjectLiteralExpression(body)) {
      return body;
    }
    if (Node.isParenthesizedExpression(body)) {
      const inner = body.getExpression();
      if (Node.isObjectLiteralExpression(inner)) {
        return inner;
      }
    }
    if (Node.isBlock(body)) {
      for (const statement of body.getStatements()) {
        if (Node.isReturnStatement(statement)) {
          const value = statement.getExpression();
          if (value && Node.isObjectLiteralExpression(value)) {
            return value;
          }
          if (value && Node.isParenthesizedExpression(value)) {
            const inner = value.getExpression();
            if (Node.isObjectLiteralExpression(inner)) {
              return inner;
            }
          }
        }
      }
    }
  }
  return undefined;
}
