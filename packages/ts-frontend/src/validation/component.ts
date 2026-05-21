import { ComponentKeys, COMPONENT_KEY_SET, COMPONENT_OPTION_CATEGORIES } from "@/runtime-types";
import { Node, Expression, PropertyAssignment } from "ts-morph";
import { validateExpectedExpressionCategory } from "./expression";
import { ValidationCtx } from "./shared";

export const validateComponentOverrideObject = (
  surfacePath: string,
  initializer: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
) => {
  if (surfacePath.endsWith(".components")) {
    return;
  }

  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    validateComponentEntry(surfacePath, property, ctx, currentEntityName);
  }
};

const validateComponentEntry = (
  surfacePath: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
  currentEntityName: string,
) => {
  const componentKey = property.getName() as ComponentKeys;

  if (!COMPONENT_KEY_SET.has(componentKey)) {
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  const optionCategories = COMPONENT_OPTION_CATEGORIES[componentKey];

  for (const entry of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(entry)) {
      continue;
    }

    const optionKey = entry.getName();
    if (!(optionKey in optionCategories)) {
      continue;
    }

    const optionValue = entry.getInitializer();
    const expectedCategory = optionCategories[optionKey as keyof typeof optionCategories];
    if (optionValue && expectedCategory) {
      validateExpectedExpressionCategory(
        `${surfacePath}.${componentKey}`,
        optionKey,
        optionValue,
        expectedCategory,
        ctx,
        { currentEntityName },
      );
    }
  }
};
