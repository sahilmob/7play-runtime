import {
  Node,
  SyntaxKind,
  type ArrowFunction,
  type Expression,
  type FunctionExpression,
  type ObjectLiteralExpression,
} from "ts-morph";

import type { SemanticEntity, SemanticProgram } from "@/semantic-model/program";
import {
  COMPONENT_KEY_SET,
  EVENT_KEY_SET,
  EVENT_SPECS,
  type ComponentKeys,
  type EventKeys,
} from "@/runtime-types";
import type {
  SemanticComponent,
  SemanticComponentOption,
  SemanticEntityModel,
  SemanticEvent,
  SemanticProgramModel,
  SemanticStateField,
  SemanticSystem,
} from "./types";

export const buildSemanticProgramModel = (program: SemanticProgram): SemanticProgramModel => ({
  sourceFile: program.sourceFile,
  analysis: program.analysis,
  root: buildSemanticEntityModel(program.root),
  topLevelDeclarations: program.topLevelDeclarations,
  prefabs: collectPrefabs(program),
  models: program.models,
  sounds: program.sounds,
  sprites: program.sprites,
  tutorials: program.tutorials,
  config: program.config,
});

export const buildSemanticEntityModel = (entity: SemanticEntity): SemanticEntityModel => ({
  entity,
  stateFields: collectStateFields(entity),
  components: collectComponents(entity),
  systems: collectSystems(entity),
  events: collectEvents(entity),
  children: new Map(
    [...entity.children.entries()].map(([name, child]) => [name, buildSemanticEntityModel(child)]),
  ),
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
      stateFields: new Map(),
      sections: {
        children: getObjectSection(initializer, "children"),
        components: getObjectSection(initializer, "components"),
        events: getObjectSection(initializer, "events"),
        state: getObjectSection(initializer, "state"),
        systems: getObjectSection(initializer, "systems"),
      },
    };

    if (semanticEntity.sections.children) {
      for (const property of semanticEntity.sections.children.getProperties()) {
        if (!Node.isPropertyAssignment(property)) {
          continue;
        }

        const childInitializer = property.getInitializer();
        if (!childInitializer || !Node.isObjectLiteralExpression(childInitializer)) {
          continue;
        }

        semanticEntity.children.set(
          property.getName(),
          createChildSemanticEntity({
            name: property.getName(),
            path: `${semanticEntity.path}.children.${property.getName()}`,
            node: childInitializer,
            parent: semanticEntity,
          }),
        );
      }
    }

    prefabs.set(name, buildSemanticEntityModel(semanticEntity));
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
    stateFields: new Map(),
    sections: {
      children: getObjectSection(node, "children"),
      components: getObjectSection(node, "components"),
      events: getObjectSection(node, "events"),
      state: getObjectSection(node, "state"),
      systems: getObjectSection(node, "systems"),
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
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    entity.children.set(
      property.getName(),
      createChildSemanticEntity({
        name: property.getName(),
        path: `${path}.children.${property.getName()}`,
        node: initializer,
        parent: entity,
      }),
    );
  }

  return entity;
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

    const kind = property.getName() as ComponentKeys;
    if (!COMPONENT_KEY_SET.has(kind)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    components.set(kind, {
      kind,
      property,
      initializer,
      options: collectComponentOptions(initializer),
    });
  }

  return components;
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

function collectSystems(entity: SemanticEntity): Map<string, SemanticSystem> {
  const systems = new Map<string, SemanticSystem>();
  const section = entity.sections.systems;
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

function collectEvents(entity: SemanticEntity): Map<string, SemanticEvent> {
  const events = new Map<string, SemanticEvent>();
  const section = entity.sections.events;
  if (!section) {
    return events;
  }

  for (const property of section.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isCallExpression(initializer)) {
      continue;
    }

    const expression = initializer.getExpression();
    if (!Node.isIdentifier(expression)) {
      continue;
    }

    const kind = expression.getText() as EventKeys;
    if (!EVENT_KEY_SET.has(kind)) {
      continue;
    }

    const spec = EVENT_SPECS[kind];
    const args = initializer.getArguments().filter(Node.isExpression);
    const callback = args.at(-1);

    events.set(property.getName(), {
      name: property.getName(),
      kind,
      property,
      call: initializer,
      callback: callback && isEventCallback(callback) ? callback : undefined,
      targetArgs: args.slice(0, spec.targetArgs),
    });
  }

  return events;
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

function isEventCallback(expression: Expression): expression is ArrowFunction | FunctionExpression {
  return Node.isArrowFunction(expression) || Node.isFunctionExpression(expression);
}

export type {
  SemanticComponent,
  SemanticComponentOption,
  SemanticEntityModel,
  SemanticEvent,
  SemanticProgramModel,
  SemanticStateField,
  SemanticSystem,
  SystemFunction,
} from "./types";
