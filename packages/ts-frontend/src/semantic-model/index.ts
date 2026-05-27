import {
  Node,
  PropertyAssignment,
  SyntaxKind,
  type ArrowFunction,
  type Expression,
  type FunctionExpression,
  type ObjectLiteralExpression,
} from "ts-morph";

import type { SemanticEntity, SemanticProgram } from "@/semantic-model/program";
import { COMPONENT_KEY_SET, type ComponentKeys } from "@/runtime-types";
import type {
  SemanticComponent,
  SemanticComponentOption,
  SemanticCollectionModel,
  SemanticEntityModel,
  SemanticProgramModel,
  SemanticStateMachine,
  SemanticStateField,
  SemanticSystem,
} from "./types";

export const buildSemanticProgramModel = (program: SemanticProgram): SemanticProgramModel => {
  const prefabs = collectPrefabs(program);
  return {
    sourceFile: program.sourceFile,
    analysis: program.analysis,
    root: buildSemanticEntityModel(program.root, prefabs),
    topLevelDeclarations: program.topLevelDeclarations,
    prefabs,
    models: program.models,
    sounds: program.sounds,
    sprites: program.sprites,
    tutorials: program.tutorials,
    config: program.config,
  };
};

export const buildSemanticEntityModel = (
  entity: SemanticEntity,
  prefabs: Map<string, SemanticEntityModel> = new Map(),
): SemanticEntityModel => ({
  entity,
  stateFields: collectStateFields(entity),
  fsmContextFields: collectFsmContextFields(entity),
  components: collectComponents(entity),
  componentFields: collectComponentFields(entity),
  onStart: collectSystems(entity, "onStart"),
  onUpdate: collectSystems(entity),
  fsm: collectStateMachine(entity),
  children: new Map(
    [...entity.children.entries()].map(([name, child]) => [
      name,
      buildSemanticEntityModel(child, prefabs),
    ]),
  ),
  collections: collectCollections(entity, prefabs),
});

function collectPrefabs(program: SemanticProgram): Map<string, SemanticEntityModel> {
  const prefabs = new Map<string, SemanticEntityModel>();

  for (const [name, namedValue] of program.prefabs.entries()) {
    const initializer = namedValue.property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    const semanticEntity: SemanticEntity = {
      name,
      path: `prefabs.${name}`,
      node: initializer,
      children: new Map(),
      collections: new Map(),
      stateFields: new Map(),
      componentFields: collectInlineComponentFieldCategories(initializer),
      sections: {
        children: getObjectSection(initializer, "children"),
        components: getObjectSection(initializer, "components"),
        fsm: getObjectSection(initializer, "fsm"),
        onStart: getObjectSection(initializer, "onStart"),
        state: getObjectSection(initializer, "state"),
        onUpdate: getObjectSection(initializer, "onUpdate"),
      },
    };

    if (semanticEntity.sections.children) {
      for (const property of semanticEntity.sections.children.getProperties()) {
        if (!Node.isPropertyAssignment(property)) {
          continue;
        }

        const childInitializer = property.getInitializer();
        if (childInitializer && Node.isObjectLiteralExpression(childInitializer)) {
          semanticEntity.children.set(
            property.getName(),
            createChildSemanticEntity({
              name: property.getName(),
              path: `${semanticEntity.path}.children.${property.getName()}`,
              node: childInitializer,
              parent: semanticEntity,
            }),
          );
          continue;
        }

        if (
          childInitializer &&
          Node.isCallExpression(childInitializer) &&
          Node.isIdentifier(childInitializer.getExpression()) &&
          childInitializer.getExpression().getText() === "collection"
        ) {
          semanticEntity.collections.set(property.getName(), {
            name: property.getName(),
            path: `${semanticEntity.path}.children.${property.getName()}`,
            call: childInitializer,
          });
        }
      }
    }

    prefabs.set(name, buildSemanticEntityModel(semanticEntity, prefabs));
  }

  return prefabs;
}

function createChildSemanticEntity({
  name,
  path,
  node,
  parent,
}: {
  name: string;
  path: string;
  node: ObjectLiteralExpression;
  parent: SemanticEntity;
}): SemanticEntity {
  const entity: SemanticEntity = {
    name,
    path,
    node,
    parent,
    children: new Map(),
    collections: new Map(),
    stateFields: new Map(),
    componentFields: collectInlineComponentFieldCategories(node),
    sections: {
      children: getObjectSection(node, "children"),
      components: getObjectSection(node, "components"),
      fsm: getObjectSection(node, "fsm"),
      onStart: getObjectSection(node, "onStart"),
      state: getObjectSection(node, "state"),
      onUpdate: getObjectSection(node, "onUpdate"),
    },
  };

  if (!entity.sections.children) {
    return entity;
  }

  for (const property of entity.sections.children.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (initializer && Node.isObjectLiteralExpression(initializer)) {
      entity.children.set(
        property.getName(),
        createChildSemanticEntity({
          name: property.getName(),
          path: `${path}.children.${property.getName()}`,
          node: initializer,
          parent: entity,
        }),
      );
      continue;
    }

    if (
      initializer &&
      Node.isCallExpression(initializer) &&
      Node.isIdentifier(initializer.getExpression()) &&
      initializer.getExpression().getText() === "collection"
    ) {
      entity.collections.set(property.getName(), {
        name: property.getName(),
        path: `${path}.children.${property.getName()}`,
        call: initializer,
      });
    }
  }

  return entity;
}

function collectCollections(
  entity: SemanticEntity,
  prefabs: Map<string, SemanticEntityModel>,
): Map<string, SemanticCollectionModel> {
  const collections = new Map<string, SemanticCollectionModel>();

  for (const [name, collection] of entity.collections.entries()) {
    const targetArg = collection.call.getArguments()[0];
    const targetName =
      targetArg && Node.isExpression(targetArg)
        ? resolveCollectionTargetName(targetArg)
        : undefined;
    if (!targetName) {
      continue;
    }
    const item = prefabs.get(targetName);
    if (!item) {
      continue;
    }

    const optionsArg = collection.call.getArguments()[1];
    let from: Expression | undefined;
    let withMapper: ArrowFunction | FunctionExpression | undefined;
    if (optionsArg && Node.isObjectLiteralExpression(optionsArg)) {
      const fromProperty = optionsArg
        .getProperties()
        .find(
          (property): property is PropertyAssignment =>
            Node.isPropertyAssignment(property) && property.getName() === "from",
        );
      const fromInitializer = fromProperty?.getInitializer();
      if (fromInitializer && Node.isExpression(fromInitializer)) {
        const mapped = resolveMappedCollectionSource(fromInitializer);
        from = mapped?.source ?? fromInitializer;
        withMapper = mapped?.mapper;
      }
    }

    collections.set(name, {
      name,
      path: collection.path,
      targetName,
      from,
      with: withMapper,
      item,
    });
  }

  return collections;
}

function resolveMappedCollectionSource(
  expression: Expression,
): { source: Expression; mapper?: ArrowFunction | FunctionExpression } | null {
  if (!Node.isCallExpression(expression) || !Node.isIdentifier(expression.getExpression())) {
    return null;
  }

  if (expression.getExpression().getText() !== "map") {
    return null;
  }

  const sourceArg = expression.getArguments()[0];
  const mapperArg = expression.getArguments()[1];
  if (!sourceArg || !Node.isExpression(sourceArg)) {
    return null;
  }

  const mapper =
    mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))
      ? mapperArg
      : undefined;

  return {
    source: sourceArg,
    mapper,
  };
}

function resolveCollectionTargetName(target: Expression | undefined): string | undefined {
  if (!target) {
    return undefined;
  }
  if (Node.isIdentifier(target)) {
    return target.getText();
  }
  if (
    Node.isPropertyAccessExpression(target) &&
    Node.isIdentifier(target.getExpression()) &&
    target.getExpression().getText() === "prefabs"
  ) {
    return target.getName();
  }
  return undefined;
}

function collectStateFields(entity: SemanticEntity): Map<string, SemanticStateField> {
  const fields = new Map<string, SemanticStateField>();
  const section = entity.sections.state;
  if (!section) {
    return fields;
  }

  for (const property of section.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer) {
      continue;
    }

    fields.set(property.getName(), {
      name: property.getName(),
      category: entity.stateFields.get(property.getName()) ?? inferStateFieldCategory(initializer),
      property,
      initializer,
    });
  }

  return fields;
}

function inferStateFieldCategory(
  initializer: Expression,
): SemanticStateField["category"] | undefined {
  if (
    initializer.getKind() === SyntaxKind.TrueKeyword ||
    initializer.getKind() === SyntaxKind.FalseKeyword
  ) {
    return "boolean";
  }

  if (Node.isStringLiteral(initializer) || Node.isNoSubstitutionTemplateLiteral(initializer)) {
    return "string";
  }

  if (
    Node.isNumericLiteral(initializer) ||
    (Node.isPrefixUnaryExpression(initializer) &&
      initializer.getOperatorToken() === SyntaxKind.MinusToken &&
      Node.isNumericLiteral(initializer.getOperand()))
  ) {
    return "scalar";
  }

  if (Node.isArrayLiteralExpression(initializer) || Node.isObjectLiteralExpression(initializer)) {
    return "structured";
  }

  if (
    Node.isCallExpression(initializer) &&
    Node.isIdentifier(initializer.getExpression()) &&
    (initializer.getExpression().getText() === "vec2" ||
      initializer.getExpression().getText() === "vec3")
  ) {
    return "structured";
  }

  return undefined;
}

function collectComponents(entity: SemanticEntity): Map<string, SemanticComponent> {
  const components = new Map<string, SemanticComponent>();
  const section = entity.sections.components;
  if (!section) {
    return components;
  }

  for (const property of section.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const kind = property.getName();
    const builtin = COMPONENT_KEY_SET.has(kind as ComponentKeys);

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    components.set(kind, {
      kind,
      builtin,
      property,
      initializer,
      options: collectComponentOptions(initializer),
    });
  }

  return components;
}

function collectComponentFields(
  entity: SemanticEntity,
): Map<string, Map<string, SemanticStateField>> {
  const componentFields = new Map<string, Map<string, SemanticStateField>>();

  for (const [componentName, fields] of entity.componentFields.entries()) {
    const component = entity.sections.components
      ?.getProperties()
      .find(
        (property): property is PropertyAssignment =>
          Node.isPropertyAssignment(property) && property.getName() === componentName,
      );
    const initializer = component?.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    const loweredFields = new Map<string, SemanticStateField>();
    for (const property of initializer.getProperties()) {
      if (!Node.isPropertyAssignment(property)) {
        continue;
      }
      const fieldInitializer = property.getInitializer();
      if (!fieldInitializer) {
        continue;
      }
      loweredFields.set(property.getName(), {
        name: property.getName(),
        category: fields.get(property.getName()) ?? inferStateFieldCategory(fieldInitializer),
        property,
        initializer: fieldInitializer,
      });
    }

    componentFields.set(componentName, loweredFields);
  }

  return componentFields;
}

function collectInlineComponentFieldCategories(
  node: ObjectLiteralExpression,
): Map<string, Map<string, NonNullable<SemanticStateField["category"]>>> {
  const componentFields = new Map<
    string,
    Map<string, NonNullable<SemanticStateField["category"]>>
  >();
  const section = getObjectSection(node, "components");
  if (!section) {
    return componentFields;
  }

  for (const property of section.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const kind = property.getName();
    if (COMPONENT_KEY_SET.has(kind as ComponentKeys)) {
      continue;
    }
    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }
    const fields = new Map<string, NonNullable<SemanticStateField["category"]>>();
    for (const fieldProperty of initializer.getProperties()) {
      if (!Node.isPropertyAssignment(fieldProperty)) {
        continue;
      }
      const fieldInitializer = fieldProperty.getInitializer();
      if (!fieldInitializer) {
        continue;
      }
      fields.set(
        fieldProperty.getName(),
        inferStateFieldCategory(fieldInitializer) ?? "structured",
      );
    }
    componentFields.set(kind, fields);
  }

  return componentFields;
}

function collectComponentOptions(
  initializer: ObjectLiteralExpression,
): Map<string, SemanticComponentOption> {
  const options = new Map<string, SemanticComponentOption>();

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const optionInitializer = property.getInitializer();
    if (!optionInitializer) {
      continue;
    }

    options.set(property.getName(), {
      name: property.getName(),
      property,
      initializer: optionInitializer,
    });
  }

  return options;
}

function collectSystems(
  entity: SemanticEntity,
  sectionName: "onUpdate" | "onStart" = "onUpdate",
): Map<string, SemanticSystem> {
  const systems = new Map<string, SemanticSystem>();
  const section = entity.sections[sectionName];
  if (!section) {
    return systems;
  }

  for (const member of section.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      systems.set(member.getName(), {
        name: member.getName(),
        property: member,
        fn: member,
      });
      continue;
    }

    if (!Node.isPropertyAssignment(member)) {
      continue;
    }

    const initializer = member.getInitializer();
    if (!initializer || !isSystemFunction(initializer)) {
      continue;
    }

    systems.set(member.getName(), {
      name: member.getName(),
      property: member,
      fn: initializer,
    });
  }

  return systems;
}

function collectStateMachine(entity: SemanticEntity): SemanticStateMachine | undefined {
  const section = entity.sections.fsm;
  if (!section) {
    return undefined;
  }

  const initial = getSectionExpression(section, "initial");
  const states = getSectionExpression(section, "states");
  if (!initial || !states) {
    return undefined;
  }

  return {
    initial,
    states,
    context: getSectionExpression(section, "context"),
    contextFields: collectContextFieldsFromFsmSection(entity, section),
    onEnter: collectLifecycleHandlers(section, "onEnter"),
    onExit: collectLifecycleHandlers(section, "onExit"),
    onUpdate: collectLifecycleHandlers(section, "onUpdate"),
  };
}

function collectFsmContextFields(entity: SemanticEntity): Map<string, SemanticStateField> {
  const section = entity.sections.fsm;
  if (!section) {
    return new Map();
  }
  return collectContextFieldsFromFsmSection(entity, section);
}

function collectContextFieldsFromFsmSection(
  entity: SemanticEntity,
  section: ObjectLiteralExpression,
): Map<string, SemanticStateField> {
  const context = getSectionExpression(section, "context");
  if (!context || !Node.isObjectLiteralExpression(context)) {
    return new Map();
  }
  const fields = new Map<string, SemanticStateField>();
  for (const property of context.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const initializer = property.getInitializer();
    if (!initializer) {
      continue;
    }
    fields.set(property.getName(), {
      name: property.getName(),
      category: inferStateFieldCategory(initializer),
      property,
      initializer,
    });
  }
  return fields;
}

function collectLifecycleHandlers(
  section: ObjectLiteralExpression,
  lifecycleName: "onEnter" | "onExit" | "onUpdate",
): Map<string, SemanticSystem> {
  const handlers = new Map<string, SemanticSystem>();
  const lifecycleSection = getObjectSection(section, lifecycleName);
  if (!lifecycleSection) {
    return handlers;
  }

  for (const member of lifecycleSection.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      handlers.set(member.getName(), {
        name: member.getName(),
        property: member,
        fn: member,
      });
      continue;
    }

    if (!Node.isPropertyAssignment(member)) {
      continue;
    }

    const initializer = member.getInitializer();
    if (!initializer || !isSystemFunction(initializer)) {
      continue;
    }

    handlers.set(member.getName(), {
      name: member.getName(),
      property: member,
      fn: initializer,
    });
  }

  return handlers;
}

function getSectionExpression(
  section: ObjectLiteralExpression,
  propertyName: string,
): Expression | undefined {
  for (const property of section.getProperties()) {
    if (!Node.isPropertyAssignment(property) || property.getName() !== propertyName) {
      continue;
    }
    const initializer = property.getInitializer();
    return initializer && Node.isExpression(initializer) ? initializer : undefined;
  }
  return undefined;
}

function getObjectSection(
  node: ObjectLiteralExpression,
  name: string,
): ObjectLiteralExpression | undefined {
  for (const property of node.getProperties()) {
    if (!Node.isPropertyAssignment(property) || property.getName() !== name) {
      continue;
    }

    const initializer = property.getInitializer();
    if (initializer && Node.isObjectLiteralExpression(initializer)) {
      return initializer;
    }
  }

  return undefined;
}

function isSystemFunction(
  expression: Expression,
): expression is ArrowFunction | FunctionExpression {
  return Node.isArrowFunction(expression) || Node.isFunctionExpression(expression);
}

export type {
  SemanticComponent,
  SemanticComponentOption,
  SemanticEntityModel,
  SemanticProgramModel,
  SemanticStateMachine,
  SemanticStateField,
  SemanticSystem,
  SystemFunction,
} from "./types";
