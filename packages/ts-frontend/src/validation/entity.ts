import { createDiagnostic } from "@/lib/diagnostics";
import { ValidationCtx } from "@/types";
import { Expression, Node, ObjectLiteralExpression, PropertyAssignment, ts } from "ts-morph";
import { EntityKeys, getRuntimeTypeShape, isAssignableToRuntimeType } from "@/runtime-types";
import { ENTITY_KEYS_LIST, ENTITY_KEY_SET, ROOT } from "@/lib/constants";
import { reportDuplicatePropertyAssignments } from "./shared";
import { validateComponentsObject } from "./component";
import { validateStateObject } from "./state";
import { validateSystemsObject } from "./system";

export const validateEntity = (name: string, init: ObjectLiteralExpression, ctx: ValidationCtx) => {
  const diagnosticsBefore = ctx.diagnostics.length;

  validateEntityObjectLiteral(name, init, ctx);

  if (ctx.diagnostics.length > diagnosticsBefore) {
    return;
  }

  if (
    !isAssignableToRuntimeType({
      runtimeTypes: ctx.runtimeTypes,
      expression: init,
      typeName: "Entity",
      bindingName: "__entity__",
    })
  ) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        init,
        ts.DiagnosticCategory.Error,
        1000,
        `${name} must match the Entity runtime shape: ${getRuntimeTypeShape(ctx.runtimeTypes, "Entity")}`,
      ),
    );
  }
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
      validateNamedObjectSection(entityName, key, initializer, ctx);
      return;
    case "systems":
      validateSystemsObject(entityName, initializer, ctx);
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

const validateNamedObjectSection = (
  entityName: string,
  key: "events",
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
        `${entityName}.${key} must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.${key}`, ctx);

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.${key} must use plain object properties only.`,
        ),
      );
      continue;
    }

    const entryName = property.getName();
    const entryInitializer = property.getInitializer();
    if (!entryInitializer || !Node.isObjectLiteralExpression(entryInitializer)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          entryInitializer ?? property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.${key}.${entryName} must be an object literal.`,
        ),
      );
    }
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
