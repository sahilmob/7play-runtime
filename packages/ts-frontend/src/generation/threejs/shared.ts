import type {
  LoweredEntityModel,
  LoweredProgramModel,
  LoweredStatement,
  LoweredStateField,
} from "@/lowered-model";

export type GeneratorNames = {
  collectionStateFields: Map<string, Map<string, LoweredStateField["category"] | undefined>>;
  collectionFsmContextFields: Map<string, Map<string, LoweredStateField["category"] | undefined>>;
  collectionComponentFields: Map<
    string,
    Map<string, Map<string, LoweredStateField["category"] | undefined>>
  >;
  prefabEntities: ReadonlyMap<string, LoweredEntityModel>;
  modelNames: ReadonlySet<string>;
  spatialProfile: GeneratorSpatialProfile;
  spriteNames: ReadonlySet<string>;
  soundNames: ReadonlySet<string>;
};

export type GeneratorSpatialProfile = {
  name: "board2d" | "side2d" | "world3d";
  projectVec2(x: string, y: string): { x: string; y: string; z: string };
  rotationAxis: "x" | "y" | "z";
};

export type LocalBinding =
  | {
      kind: "value";
      emitted: string;
    }
  | {
      kind: "observable";
      emitted: string;
    }
  | {
      kind: "collectionRuntimeObject";
      emitted: string;
      collectionName: string;
      entityName?: string;
      storeBinding?: string;
    }
  | {
      kind: "namedRuntimeObject";
      emitted: string;
      worldEntityName: string;
      entityName?: string;
    }
  | {
      kind: "entityRef";
      emitted: string;
      entityName?: string;
      collectionName?: string;
      storeBinding?: string;
    };

export type GeneratorState = {
  nextSyntheticBindingId: number;
  nextRenderStatementId: number;
  currentPipeScope?: string;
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

export function collectCollectionFsmContextFields(
  entity: LoweredEntityModel,
  collectionFsmContextFields: Map<string, Map<string, LoweredStateField["category"] | undefined>>,
): void {
  for (const collection of entity.collections.values()) {
    collectionFsmContextFields.set(
      collection.name,
      new Map(collection.item.fsmContextFields.map((field) => [field.name, field.category])),
    );
    collectCollectionFsmContextFields(collection.item, collectionFsmContextFields);
  }
  for (const child of entity.children.values()) {
    collectCollectionFsmContextFields(child, collectionFsmContextFields);
  }
}

export function collectCollectionComponentFields(
  entity: LoweredEntityModel,
  collectionComponentFields: Map<
    string,
    Map<string, Map<string, LoweredStateField["category"] | undefined>>
  >,
): void {
  for (const collection of entity.collections.values()) {
    collectionComponentFields.set(
      collection.name,
      new Map(
        collection.item.dataComponents.map((component) => [
          component.name,
          new Map(component.fields.map((field) => [field.name, field.category])),
        ]),
      ),
    );
    collectCollectionComponentFields(collection.item, collectionComponentFields);
  }
  for (const child of entity.children.values()) {
    collectCollectionComponentFields(child, collectionComponentFields);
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
        name: "board2d",
        projectVec2(x, y) {
          return { x, y, z: "0" };
        },
        rotationAxis: "z",
      };
    case "side2d":
      return {
        name: "side2d",
        projectVec2(x, y) {
          return { x, y, z: "0" };
        },
        rotationAxis: "z",
      };
    default:
      return {
        name: "world3d",
        projectVec2(x, y) {
          return { x, y, z: "0" };
        },
        rotationAxis: "y",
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
  if (
    entity.dataComponents.some((component) =>
      component.fields.some((field) => field.category === "string"),
    )
  ) {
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
  if (
    entity.dataComponents.some((component) =>
      component.fields.some((field) => field.category === "structured"),
    )
  ) {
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
