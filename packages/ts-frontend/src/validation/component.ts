import {
  COMPONENT_KEY_SET,
  COMPONENT_KEYS_LIST,
  COMPONENT_OPTION_KEYS,
  REQUIRED_COMPONENT_OPTION_KEYS,
} from "@/lib/constants";
import { createDiagnostic } from "@/lib/diagnostics";
import { ComponentKeys } from "@/runtime-types";
import { ValidationCtx } from "@/types";
import { ts, Node, Expression, PropertyAssignment } from "ts-morph";
import { reportDuplicatePropertyAssignments } from "./shared";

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

  const allowedOptionKeys = COMPONENT_OPTION_KEYS[componentKey];
  const requiredOptionKeys = REQUIRED_COMPONENT_OPTION_KEYS[componentKey] ?? [];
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

  if (componentKey === "scale") {
    const hasScalar = seenOptionKeys.has("scalar");
    const hasVec3 = seenOptionKeys.has("vec3");
    if (hasScalar === hasVec3) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          initializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.components.scale must declare exactly one of "scalar" or "vec3".`,
        ),
      );
    }
  }
};
