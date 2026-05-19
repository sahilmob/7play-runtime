import { createDiagnostic } from "@/lib/diagnostics";
import { ValidationCtx } from "@/types";
import { Expression, Node, ObjectLiteralExpression, PropertyAssignment, ts } from "ts-morph";
import { EntityKeys } from "@/runtime-types";
import { ENTITY_KEYS_LIST, ENTITY_KEY_SET, ROOT } from "@/lib/constants";
import { reportDuplicatePropertyAssignments } from "./shared";
import { validateComponentsObject } from "./component";
import { validateEventsObject } from "./event";
import { validateStateObject } from "./state";
import { validateSystemsObject } from "./system";

export const validateEntity = (name: string, init: ObjectLiteralExpression, ctx: ValidationCtx) => {
  validateEntityObjectLiteral(name, init, ctx);
};

const validateEntityObjectLiteral = (
  entityName: string,
  entity: ObjectLiteralExpression,
  ctx: ValidationCtx,
) => {
  reportDuplicatePropertyAssignments(entity, entityName, ctx);

  for (const property of entity.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName} must use plain object properties only.`,
        ),
      );
      continue;
    }

    validateEntityProperty(entityName, property, ctx);
  }
};

const validateEntityProperty = (
  entityName: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
) => {
  const key = property.getName() as EntityKeys;

  if (!ENTITY_KEY_SET.has(key)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        property.getNameNode(),
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName} contains unsupported key "${key}". Allowed entity keys: ${ENTITY_KEYS_LIST.join(", ")}.`,
      ),
    );
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        property,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.${key} must have an initializer.`,
      ),
    );
    return;
  }

  switch (key) {
    case "events":
      validateEventsObject(entityName, initializer, ctx);
      return;
    case "systems":
      validateSystemsObject(`${entityName}.systems`, initializer, ctx);
      return;
    case "components":
      validateComponentsObject(entityName, initializer, ctx);
      return;
    case "state":
      validateStateObject(entityName, initializer, ctx);
      return;
    case "children":
      validateChildrenObject(entityName, initializer, ctx);
      return;
  }
};

const validateChildrenObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.children must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.children`, ctx);

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.children must use plain object properties only.`,
        ),
      );
      continue;
    }

    const childName = property.getName();
    if (childName === ROOT) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property.getNameNode(),
          ts.DiagnosticCategory.Error,
          1000,
          `'${ROOT}' is reserved for the implicit program root entity and cannot be used as a child name.`,
        ),
      );
    }
    const childInitializer = property.getInitializer();
    if (!childInitializer || !Node.isObjectLiteralExpression(childInitializer)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          childInitializer ?? property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.children.${childName} must be an entity object literal.`,
        ),
      );
      continue;
    }

    validateEntity(`${entityName}.children.${childName}`, childInitializer, ctx);
  }
};
