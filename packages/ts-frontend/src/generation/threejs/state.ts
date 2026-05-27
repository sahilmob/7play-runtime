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
  return buildFieldStorageDeclarations(
    entity.stateFields.filter(
      (field) =>
        field.category !== "string" &&
        field.category !== "structured" &&
        !isCanonicalNumericStateField(entity, field.name),
    ),
    entity.stateFields.filter((field) => field.category === "string"),
    entity.stateFields.filter((field) => field.category === "structured"),
    `${binding}_state`,
    `${binding}_state_strings`,
    `${binding}_state_objects`,
  );
}

export function buildFsmContextStorageDeclarations(
  entity: LoweredEntityModel,
  binding: string,
): string[] {
  return buildFieldStorageDeclarations(
    entity.fsmContextFields.filter(
      (field) => field.category !== "string" && field.category !== "structured",
    ),
    entity.fsmContextFields.filter((field) => field.category === "string"),
    entity.fsmContextFields.filter((field) => field.category === "structured"),
    `${binding}_fsm_context_state`,
    `${binding}_fsm_context_state_strings`,
    `${binding}_fsm_context_state_objects`,
  );
}

function buildFieldStorageDeclarations(
  numericFields: LoweredEntityModel["stateFields"],
  stringFields: LoweredEntityModel["stateFields"],
  objectFields: LoweredEntityModel["stateFields"],
  numericStoreId: string,
  stringStoreId: string,
  objectStoreId: string,
): string[] {
  const lines: string[] = [];

  if (numericFields.length > 0) {
    lines.push(
      `const ${numericStoreId} = createStoreComponent({ ${numericFields
        .map((field) => `${field.name}: "${field.category === "boolean" ? "ui8" : "f32"}"`)
        .join(", ")} });`,
    );
  }

  if (stringFields.length > 0) {
    lines.push(
      `const ${stringStoreId} = createStoreComponent({ ${stringFields
        .map((field) => `${field.name}: "ui32"`)
        .join(", ")} });`,
    );
  }

  if (objectFields.length > 0) {
    lines.push(
      `const ${objectStoreId} = createObjectStoreComponent({ ${objectFields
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
  return buildFieldStorageInitialization(
    entity.stateFields.filter(
      (field) =>
        field.category !== "string" &&
        field.category !== "structured" &&
        !isCanonicalNumericStateField(entity, field.name),
    ),
    entity.stateFields.filter((field) => field.category === "string"),
    entity.stateFields.filter((field) => field.category === "structured"),
    entity,
    binding,
    bindingMap,
    names,
    `${storeBinding}_state`,
    `${storeBinding}_state_strings`,
    `${storeBinding}_state_objects`,
  );
}

export function buildFsmContextStorageInitialization(
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  storeBinding = binding,
): string[] {
  return buildFieldStorageInitialization(
    entity.fsmContextFields.filter(
      (field) => field.category !== "string" && field.category !== "structured",
    ),
    entity.fsmContextFields.filter((field) => field.category === "string"),
    entity.fsmContextFields.filter((field) => field.category === "structured"),
    entity,
    binding,
    bindingMap,
    names,
    `${storeBinding}_fsm_context_state`,
    `${storeBinding}_fsm_context_state_strings`,
    `${storeBinding}_fsm_context_state_objects`,
  );
}

function buildFieldStorageInitialization(
  numericFields: LoweredEntityModel["stateFields"],
  stringFields: LoweredEntityModel["stateFields"],
  objectFields: LoweredEntityModel["stateFields"],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  numericStoreId: string,
  stringStoreId: string,
  objectStoreId: string,
): string[] {
  const lines: string[] = [];

  if (numericFields.length > 0) {
    lines.push(`addComponent(world, ${numericStoreId}, ${binding});`);
    for (const field of numericFields) {
      lines.push(
        `${numericStoreId}.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names)};`,
      );
    }
  }

  if (stringFields.length > 0) {
    lines.push(`addComponent(world, ${stringStoreId}, ${binding});`);
    for (const field of stringFields) {
      lines.push(
        `${stringStoreId}.${field.name}[${binding}] = __internRuntimeString(world, ${emitExpression(field.initializer, entity, binding, bindingMap, names)});`,
      );
    }
  }

  if (objectFields.length > 0) {
    lines.push(`addComponent(world, ${objectStoreId}, ${binding});`);
    for (const field of objectFields) {
      lines.push(
        `${objectStoreId}.${field.name}[${binding}] = ${emitExpression(field.initializer, entity, binding, bindingMap, names)};`,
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
