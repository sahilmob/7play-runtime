import type {
  LoweredEntityModel,
  LoweredProgramModel,
  LoweredStatement,
  LoweredStateField,
} from "@/lowered-model";

export type GeneratorNames = {
  collectionStateFields: Map<string, Map<string, LoweredStateField["category"] | undefined>>;
  modelNames: ReadonlySet<string>;
  spatialProfile: GeneratorSpatialProfile;
  spriteNames: ReadonlySet<string>;
  soundNames: ReadonlySet<string>;
};

export type GeneratorSpatialProfile = {
  name: "board2d" | "side2d" | "world3d";
  depthAxis: "x" | "y" | "z";
  horizontalAxis: "x" | "y" | "z";
  projectVec2(x: string, y: string): { x: string; y: string; z: string };
  rotationAxis: "x" | "y" | "z";
  verticalAxis: "x" | "y" | "z";
};

export type LocalBinding =
  | {
      kind: "value";
      emitted: string;
    }
  | {
      kind: "entity";
      emitted: string;
      entityName?: string;
      collectionName?: string;
      storeBinding?: string;
    };

export type GeneratorState = {
  nextRenderStatementId: number;
  program: LoweredProgramModel;
  renderTemplateDeclarations: string[];
  renderTemplateKeys: Set<string>;
};

export type EmitStatementsFn = (
  statements: LoweredStatement[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  locals?: Map<string, LocalBinding>,
  loopBindings?: string[],
  selfStoreBinding?: string,
) => string;

export function hasOverlayEntities(program: LoweredProgramModel): boolean {
  return (
    program.features.joystick ||
    !!program.config?.hud?.tutorial ||
    program.tutorials.length > 0 ||
    entityHasOverlayEntities(program.root)
  );
}

function entityHasOverlayEntities(entity: LoweredEntityModel): boolean {
  const hasOverlayComponent = [...entity.components.values()].some(
    (component) =>
      component.kind === "space" ||
      component.kind === "size" ||
      component.kind === "anchor" ||
      component.kind === "text" ||
      component.kind === "follow" ||
      component.kind === "sprite",
  );
  return (
    hasOverlayComponent ||
    [...entity.children.values()].some(entityHasOverlayEntities) ||
    [...entity.collections.values()].some((collection) => entityHasOverlayEntities(collection.item))
  );
}

export function collectEntityBindings(entity: LoweredEntityModel, bindingMap: Map<string, string>) {
  bindingMap.set(entity.path, entity.name);
  bindingMap.set(entity.name, entity.name);
  for (const child of entity.children.values()) {
    collectEntityBindings(child, bindingMap);
  }
  for (const collection of entity.collections.values()) {
    bindingMap.set(collection.path, collection.name);
    collectEntityBindings(collection.item, bindingMap);
  }
}

export function collectCollectionStateFields(
  entity: LoweredEntityModel,
  collectionStateFields: Map<string, Map<string, LoweredStateField["category"] | undefined>>,
): void {
  for (const collection of entity.collections.values()) {
    collectionStateFields.set(
      collection.name,
      new Map(collection.item.stateFields.map((field) => [field.name, field.category])),
    );
    collectCollectionStateFields(collection.item, collectionStateFields);
  }
  for (const child of entity.children.values()) {
    collectCollectionStateFields(child, collectionStateFields);
  }
}

export function sanitizeRenderName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, "_");
}

export function resolveGeneratorSpatialProfile(
  program: LoweredProgramModel,
): GeneratorSpatialProfile {
  const configuredSpace =
    program.config?.space?.kind === "string-literal" ? program.config.space.value : undefined;

  switch (configuredSpace) {
    case "board2d":
      return {
        depthAxis: "z",
        horizontalAxis: "x",
        name: "board2d",
        projectVec2(x, y) {
          return { x, y, z: "0" };
        },
        rotationAxis: "z",
        verticalAxis: "y",
      };
    case "side2d":
      return {
        depthAxis: "z",
        horizontalAxis: "x",
        name: "side2d",
        projectVec2(x, y) {
          return { x, y, z: "0" };
        },
        rotationAxis: "z",
        verticalAxis: "y",
      };
    default:
      return {
        depthAxis: "y",
        horizontalAxis: "x",
        name: "world3d",
        projectVec2(x, y) {
          return { x, y: "0", z: y };
        },
        rotationAxis: "y",
        verticalAxis: "z",
      };
  }
}

export function findEntity(
  entity: LoweredEntityModel,
  entityName: string,
): LoweredEntityModel | undefined {
  if (entity.name === entityName) {
    return entity;
  }
  for (const child of entity.children.values()) {
    const found = findEntity(child, entityName);
    if (found) {
      return found;
    }
  }
  return undefined;
}

export function hasStringState(entity: LoweredEntityModel): boolean {
  if (entity.stateFields.some((field) => field.category === "string")) {
    return true;
  }
  return (
    [...entity.children.values()].some(hasStringState) ||
    [...entity.collections.values()].some((collection) => hasStringState(collection.item))
  );
}

export function hasStructuredState(entity: LoweredEntityModel): boolean {
  if (entity.stateFields.some((field) => field.category === "structured")) {
    return true;
  }
  return (
    [...entity.children.values()].some(hasStructuredState) ||
    [...entity.collections.values()].some((collection) => hasStructuredState(collection.item))
  );
}

export function indent(source: string): string {
  if (!source) return "  ";
  return source
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
}

export function wrapRepeatedRenderFrame(binding: string, body: string): string {
  return `__beginRepeatedRenderFrame(${binding});\n${body}\n__endRepeatedRenderFrame(${binding});`;
}
