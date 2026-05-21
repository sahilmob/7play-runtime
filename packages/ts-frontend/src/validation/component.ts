import {
  BuiltinSurfaceSpec,
  COMPONENT_KEYS_LIST,
  COMPONENT_KEY_SET,
  COMPONENT_SPECS,
} from "@/lib/builtins";
import { createDiagnostic } from "@/lib/diagnostics";
import { ComponentKeys } from "@/runtime-types";
import { ts, Node, Expression, PropertyAssignment } from "ts-morph";
import { validateExpectedExpressionCategory } from "./expression";
import { getEntityBindingName, reportDuplicatePropertyAssignments, ValidationCtx } from "./shared";

export const validateComponentsObject = (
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
        `${entityName}.components must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.components`, ctx);

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components must use plain object properties only.`,
        ),
      );
      continue;
    }

    validateComponentEntry(entityName, property, ctx);
  }
};

const validateComponentEntry = (
  entityName: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
) => {
  const currentEntityName = getEntityBindingName(entityName);
  const componentKey = property.getName() as ComponentKeys;

  if (!COMPONENT_KEY_SET.has(componentKey)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        property.getNameNode(),
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.components contains unsupported component "${componentKey}". Allowed components: ${COMPONENT_KEYS_LIST.join(", ")}.`,
      ),
    );
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer ?? property,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.components.${componentKey} must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.components.${componentKey}`, ctx);

  const componentSpec = COMPONENT_SPECS[componentKey] as BuiltinSurfaceSpec;
  const allowedOptionKeys = componentSpec.allowedOptions;
  const requiredOptionKeys = componentSpec.requiredOptions ?? [];
  const seenOptionKeys = new Set<string>();

  for (const entry of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(entry)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          entry,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components.${componentKey} must use plain object properties only.`,
        ),
      );
      continue;
    }

    const optionKey = entry.getName();
    seenOptionKeys.add(optionKey);

    if (!allowedOptionKeys.includes(optionKey)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          entry.getNameNode(),
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components.${componentKey} contains unsupported option "${optionKey}". Allowed options: ${allowedOptionKeys.join(", ") || "(none)"}.`,
        ),
      );
      continue;
    }

    const optionValue = entry.getInitializer();
    const expectedCategory = componentSpec.optionCategories?.[optionKey];
    if (optionValue && expectedCategory) {
      validateExpectedExpressionCategory(
        `${entityName}.components.${componentKey}`,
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
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          initializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components.${componentKey} must declare "${requiredOptionKey}".`,
        ),
      );
    }
  }

  if (componentSpec.exclusiveOptions) {
    const presentExclusiveOptions = componentSpec.exclusiveOptions.filter((option: string) =>
      seenOptionKeys.has(option),
    );
    if (presentExclusiveOptions.length !== 1) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          initializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components.${componentKey} must declare exactly one of ${componentSpec.exclusiveOptions.map((option: string) => `"${option}"`).join(" or ")}.`,
        ),
      );
    }
  }
};
