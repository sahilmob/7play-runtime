import { pushDiagnostic } from "@/lib/diagnostics";
import { Expression, Node, ObjectLiteralExpression } from "ts-morph";
import { EntityKeys } from "@/runtime-types";
import { ENTITY_KEY_SET, ROOT } from "@/lib/constants";
import { ValidationCtx } from "./shared";
import { validateEventsObject } from "./event";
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
      case "events":
        validateEventsObject(name, initializer, ctx);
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
    if (!childInitializer || !Node.isObjectLiteralExpression(childInitializer)) {
      continue;
    }

    validateEntity(`${entityName}.children.${childName}`, childInitializer, ctx);
  }
};
