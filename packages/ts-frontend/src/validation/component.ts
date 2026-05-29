import { ComponentKeys, COMPONENT_KEY_SET, COMPONENT_OPTION_CATEGORIES } from "@/runtime-types";
import { pushDiagnostic } from "@/lib/diagnostics";
import { Node, Expression, PropertyAssignment } from "ts-morph";
import type { StateFieldCategory } from "@/analysis/program";
import { validateExpectedExpressionCategory } from "./expression";
import { ValidationCtx } from "./shared";

const SPAWN_OVERRIDE_COMPONENT_KEY_SET = new Set<ComponentKeys>([
  "follow",
  "pathFollow",
  "pos",
  "rotate",
  "scale",
  "text",
  "tint",
  "visible",
]);

export const validateComponentOverrideObject = (
  surfacePath: string,
  initializer: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
  allowedComponentFields?: Map<string, Map<string, StateFieldCategory>>,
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

    validateComponentEntry(surfacePath, property, ctx, currentEntityName, allowedComponentFields);
  }
};

export const validateSpawnOverrideObject = (
  surfacePath: string,
  initializer: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
  prefabName: string,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  const prefabStateFields = ctx.analysis.prefabStateFieldsByName.get(prefabName) ?? new Map();
  const prefabFsmContextFields =
    ctx.analysis.prefabFsmContextFieldsByName.get(prefabName) ?? new Map();

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const key = property.getName();
    const value = property.getInitializer();
    if (!value) {
      continue;
    }

    if (key === "state" && Node.isObjectLiteralExpression(value)) {
      validateStoreOverrideEntries(
        `${surfacePath}.state`,
        value,
        prefabStateFields,
        ctx,
        currentEntityName,
      );
      continue;
    }

    if (key === "fsm" && Node.isObjectLiteralExpression(value)) {
      const contextProperty = value
        .getProperties()
        .find(
          (entry): entry is PropertyAssignment =>
            Node.isPropertyAssignment(entry) && entry.getName() === "context",
        );
      const contextInitializer = contextProperty?.getInitializer();
      if (contextInitializer && Node.isObjectLiteralExpression(contextInitializer)) {
        validateStoreOverrideEntries(
          `${surfacePath}.fsm.context`,
          contextInitializer,
          prefabFsmContextFields,
          ctx,
          currentEntityName,
        );
      }
      continue;
    }

    if (COMPONENT_KEY_SET.has(key as ComponentKeys)) {
      if (!SPAWN_OVERRIDE_COMPONENT_KEY_SET.has(key as ComponentKeys)) {
        pushDiagnostic(
          ctx,
          property,
          `${surfacePath}.${key} is not supported in spawn overrides yet.`,
        );
        continue;
      }
      validateComponentEntry(
        surfacePath,
        property,
        ctx,
        currentEntityName,
        ctx.analysis.prefabComponentFieldsByName.get(prefabName),
      );
      continue;
    }

    pushDiagnostic(
      ctx,
      property,
      `${surfacePath}.${key} does not exist on prefab "${prefabName}".`,
    );
  }
};

export function validateCollectionMappedObject(
  surfacePath: string,
  initializer: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
  targetName: string,
  options: {
    stateFields: Map<string, StateFieldCategory>;
    fsmContextFields: Map<string, StateFieldCategory>;
    componentFields: Map<string, Map<string, StateFieldCategory>>;
  },
) {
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

    if (options.stateFields.has(key)) {
      validateExpectedExpressionCategory(
        surfacePath,
        key,
        value,
        options.stateFields.get(key)!,
        ctx,
        { currentEntityName },
      );
      continue;
    }

    if (options.fsmContextFields.has(key)) {
      validateExpectedExpressionCategory(
        surfacePath,
        key,
        value,
        options.fsmContextFields.get(key)!,
        ctx,
        { currentEntityName },
      );
      continue;
    }

    if (options.componentFields.has(key)) {
      validateComponentEntry(
        surfacePath,
        property,
        ctx,
        currentEntityName,
        options.componentFields,
      );
      continue;
    }

    pushDiagnostic(
      ctx,
      property,
      `${surfacePath}.${key} does not exist on prefab "${targetName}".`,
    );
  }
}

function validateStoreOverrideEntries(
  surfacePath: string,
  initializer: import("ts-morph").ObjectLiteralExpression,
  fields: Map<string, import("@/analysis/program").StateFieldCategory>,
  ctx: ValidationCtx,
  currentEntityName: string,
) {
  for (const entry of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(entry)) {
      continue;
    }

    const fieldName = entry.getName();
    const fieldValue = entry.getInitializer();
    const expectedCategory = fields.get(fieldName);
    if (!fieldValue) {
      continue;
    }
    if (!expectedCategory) {
      pushDiagnostic(ctx, entry, `${surfacePath}.${fieldName} does not exist on the target.`);
      continue;
    }

    validateExpectedExpressionCategory(surfacePath, fieldName, fieldValue, expectedCategory, ctx, {
      currentEntityName,
    });
  }
}

const validateComponentEntry = (
  surfacePath: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
  currentEntityName: string,
  allowedComponentFields?: Map<string, Map<string, StateFieldCategory>>,
) => {
  const componentKey = property.getName() as ComponentKeys;

  if (
    allowedComponentFields &&
    COMPONENT_KEY_SET.has(componentKey) &&
    !allowedComponentFields.has(componentKey)
  ) {
    pushDiagnostic(ctx, property, `${surfacePath}.${componentKey} does not exist on the target.`);
    return;
  }

  if (!COMPONENT_KEY_SET.has(componentKey)) {
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  const optionCategories = COMPONENT_OPTION_CATEGORIES[componentKey];
  const allowedOptions = allowedComponentFields?.get(componentKey);

  for (const entry of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(entry)) {
      continue;
    }

    const optionKey = entry.getName();
    if (allowedOptions && !allowedOptions.has(optionKey)) {
      pushDiagnostic(
        ctx,
        entry,
        `${surfacePath}.${componentKey}.${optionKey} does not exist on the target.`,
      );
      continue;
    }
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
