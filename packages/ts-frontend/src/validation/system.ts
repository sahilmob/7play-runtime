import { BuiltinSurfaceSpec, SYSTEM_KEYS_LIST, SYSTEM_KEY_SET, SYSTEM_SPECS } from "@/lib/builtins";
import { createDiagnostic } from "@/lib/diagnostics";
import { SystemKeys } from "@/runtime-types";
import { ValidationCtx } from "@/types";
import { Expression, Node, PropertyAssignment, ts } from "ts-morph";
import { reportDuplicatePropertyAssignments } from "./shared";

export const validateSystemsObject = (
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
        `${entityName}.systems must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.systems`, ctx);
  const seenSystemNames = new Set<string>();

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.systems must use plain object properties only.`,
        ),
      );
      continue;
    }

    const systemName = property.getName();
    if (seenSystemNames.has(systemName)) {
      continue;
    }
    seenSystemNames.add(systemName);

    validateSystemEntry(entityName, property, ctx);
  }
};

const validateSystemEntry = (
  entityName: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
) => {
  const systemName = property.getName();
  const initializer = property.getInitializer();

  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer ?? property,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.systems.${systemName} must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.systems.${systemName}`, ctx);

  const kindProperties = initializer.getProperties().filter(Node.isPropertyAssignment);

  if (kindProperties.length !== 1) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.systems.${systemName} must declare exactly one system kind.`,
      ),
    );
    return;
  }

  const kindProperty = kindProperties[0];
  const systemKind = kindProperty.getName() as SystemKeys;

  if (!SYSTEM_KEY_SET.has(systemKind)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        kindProperty.getNameNode(),
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.systems.${systemName} contains unsupported system kind "${systemKind}". Allowed system kinds: ${SYSTEM_KEYS_LIST.join(", ")}.`,
      ),
    );
    return;
  }

  const kindInitializer = kindProperty.getInitializer();
  if (!kindInitializer || !Node.isObjectLiteralExpression(kindInitializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        kindInitializer ?? kindProperty,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.systems.${systemName}.${systemKind} must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(
    kindInitializer,
    `${entityName}.systems.${systemName}.${systemKind}`,
    ctx,
  );

  const systemSpec = SYSTEM_SPECS[systemKind] as BuiltinSurfaceSpec;
  const allowedOptionKeys = systemSpec.allowedOptions;
  const requiredOptionKeys = systemSpec.requiredOptions ?? [];
  const seenOptionKeys = new Set<string>();

  for (const optionProperty of kindInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(optionProperty)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          optionProperty,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.systems.${systemName}.${systemKind} must use plain object properties only.`,
        ),
      );
      continue;
    }

    const optionKey = optionProperty.getName();
    seenOptionKeys.add(optionKey);

    if (!allowedOptionKeys.includes(optionKey)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          optionProperty.getNameNode(),
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.systems.${systemName}.${systemKind} contains unsupported option "${optionKey}". Allowed options: ${allowedOptionKeys.join(", ") || "(none)"}.`,
        ),
      );
    }
  }

  for (const requiredOptionKey of requiredOptionKeys) {
    if (!seenOptionKeys.has(requiredOptionKey)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          kindInitializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.systems.${systemName}.${systemKind} must declare "${requiredOptionKey}".`,
        ),
      );
    }
  }

  if (systemSpec.exclusiveOptions) {
    const presentExclusiveOptions = systemSpec.exclusiveOptions.filter((option: string) =>
      seenOptionKeys.has(option),
    );
    if (presentExclusiveOptions.length !== 1) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          kindInitializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.systems.${systemName}.${systemKind} must declare exactly one of ${systemSpec.exclusiveOptions.map((option: string) => `"${option}"`).join(" or ")}.`,
        ),
      );
    }
  }
};
