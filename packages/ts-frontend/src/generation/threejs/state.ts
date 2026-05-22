import type { LoweredEntityModel } from "@/lowered-model";

import type { GeneratorNames } from "./shared";
import { emitExpression } from "./expressions";
import { findEntity } from "./shared";

export function buildStateStorage(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  storeBinding = binding,
): string {
  return [
    ...buildStateStorageDeclarations(entity, storeBinding),
    ...buildStateStorageInitialization(entity, binding, bindingMap, names, storeBinding),
  ].join("\n");
}

export function buildStateStorageDeclarations(
  entity: LoweredEntityModel,
  binding: string,
): string[] {
  const numericFields = entity.stateFields.filter(
    (field) =>
      field.category !== "string" &&
      field.category !== "structured" &&
      !isCanonicalNumericStateField(entity, field.name),
  );
  const stringFields = entity.stateFields.filter((field) => field.category === "string");
  const objectFields = entity.stateFields.filter((field) => field.category === "structured");
  const lines: string[] = [];

  if (numericFields.length > 0) {
    lines.push(
      `const ${binding}_state = createStoreComponent({ ${numericFields
        .map((field) => `${field.name}: "${field.category === "boolean" ? "ui8" : "f32"}"`)
        .join(", ")} });`,
    );
  }

  if (stringFields.length > 0) {
    lines.push(
      `const ${binding}_state_strings = createStoreComponent({ ${stringFields
        .map((field) => `${field.name}: "ui32"`)
        .join(", ")} });`,
    );
  }

  if (objectFields.length > 0) {
    lines.push(
      `const ${binding}_state_objects = createObjectStoreComponent({ ${objectFields
        .map((field) => `${field.name}: true`)
        .join(", ")} });`,
    );
  }

  return lines;
}

export function buildStateStorageInitialization(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  storeBinding = binding,
): string[] {
  const numericFields = entity.stateFields.filter(
    (field) =>
      field.category !== "string" &&
      field.category !== "structured" &&
      !isCanonicalNumericStateField(entity, field.name),
  );
  const stringFields = entity.stateFields.filter((field) => field.category === "string");
  const objectFields = entity.stateFields.filter((field) => field.category === "structured");
  const lines: string[] = [];

  if (numericFields.length > 0) {
    lines.push(`addComponent(world, ${storeBinding}_state, ${binding});`);
    for (const field of numericFields) {
      lines.push(
        `${storeBinding}_state.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names)};`,
      );
    }
  }

  if (stringFields.length > 0) {
    lines.push(`addComponent(world, ${storeBinding}_state_strings, ${binding});`);
    for (const field of stringFields) {
      lines.push(
        `${storeBinding}_state_strings.${field.name}[${binding}] = __internRuntimeString(world, ${emitExpression(field.initializer, entity, binding, bindingMap, names)});`,
      );
    }
  }

  if (objectFields.length > 0) {
    lines.push(`addComponent(world, ${storeBinding}_state_objects, ${binding});`);
    for (const field of objectFields) {
      lines.push(
        `${storeBinding}_state_objects.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names)};`,
      );
    }
  }

  return lines;
}

export function isCanonicalNumericStateField(
  entity: LoweredEntityModel,
  stateKey: string,
): boolean {
  return (
    entity.features.canonicalStateBindings.dragActive === stateKey ||
    entity.features.canonicalStateBindings.joystickActive === stateKey
  );
}

export function resolveCanonicalStateStore(
  currentEntity: LoweredEntityModel,
  entityName: string,
  stateKey: string,
): string | undefined {
  const targetEntity =
    entityName === currentEntity.name ? currentEntity : findEntity(currentEntity, entityName);
  if (!targetEntity) {
    return undefined;
  }
  if (targetEntity.features.canonicalStateBindings.dragActive === stateKey) {
    return "DragState.active";
  }
  if (targetEntity.features.canonicalStateBindings.joystickActive === stateKey) {
    return "JoystickState.active";
  }
  return undefined;
}
