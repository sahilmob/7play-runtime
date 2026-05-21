import {
  BuiltinSurfaceSpec,
  COMPONENT_KEYS_LIST,
  COMPONENT_KEY_SET,
  COMPONENT_SPECS,
} from "@/lib/builtins";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ComponentKeys } from "@/runtime-types";
import { Node, Expression, PropertyAssignment } from "ts-morph";
import { validateExpectedExpressionCategory } from "./expression";
import { getEntityBindingName, reportDuplicatePropertyAssignments, ValidationCtx } from "./shared";

export const validateComponentsObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  validateComponentOverrideObject(
    `${entityName}.components`,
    initializer,
    ctx,
    getEntityBindingName(entityName),
  );
};

export const validateComponentOverrideObject = (
  surfacePath: string,
  initializer: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(ctx, initializer, `${surfacePath} must be an object literal.`);
    return;
  }

  reportDuplicatePropertyAssignments(initializer, surfacePath, ctx);

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      pushDiagnostic(ctx, property, `${surfacePath} must use plain object properties only.`);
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
    pushDiagnostic(
      ctx,
      property.getNameNode(),
      `${surfacePath} contains unsupported component "${componentKey}". Allowed components: ${COMPONENT_KEYS_LIST.join(", ")}.`,
    );
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(
      ctx,
      initializer ?? property,
      `${surfacePath}.${componentKey} must be an object literal.`,
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${surfacePath}.${componentKey}`, ctx);

  const componentSpec = COMPONENT_SPECS[componentKey] as BuiltinSurfaceSpec;
  const allowedOptionKeys = componentSpec.allowedOptions;
  const requiredOptionKeys = componentSpec.requiredOptions ?? [];
  const seenOptionKeys = new Set<string>();

  for (const entry of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(entry)) {
      pushDiagnostic(
        ctx,
        entry,
        `${surfacePath}.${componentKey} must use plain object properties only.`,
      );
      continue;
    }

    const optionKey = entry.getName();
    seenOptionKeys.add(optionKey);

    if (!allowedOptionKeys.includes(optionKey)) {
      pushDiagnostic(
        ctx,
        entry.getNameNode(),
        `${surfacePath}.${componentKey} contains unsupported option "${optionKey}". Allowed options: ${allowedOptionKeys.join(", ") || "(none)"}.`,
      );
      continue;
    }

    const optionValue = entry.getInitializer();
    const expectedCategory = componentSpec.optionCategories?.[optionKey];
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

  for (const requiredOptionKey of requiredOptionKeys) {
    if (!seenOptionKeys.has(requiredOptionKey)) {
      pushDiagnostic(
        ctx,
        initializer,
        `${surfacePath}.${componentKey} must declare "${requiredOptionKey}".`,
      );
    }
  }

  if (componentSpec.exclusiveOptions) {
    const presentExclusiveOptions = componentSpec.exclusiveOptions.filter((option: string) =>
      seenOptionKeys.has(option),
    );
    if (presentExclusiveOptions.length !== 1) {
      pushDiagnostic(
        ctx,
        initializer,
        `${surfacePath}.${componentKey} must declare exactly one of ${componentSpec.exclusiveOptions.map((option: string) => `"${option}"`).join(" or ")}.`,
      );
    }
  }
};
