import { CONFIG, MODELS, PREFABS, ROOT, SOUNDS, SPRITES, TUTORIALS } from "@/lib/constants";
import type { TopLevelObjectNames } from "@/runtime-types";
import type { ProgramAnalysis, StateFieldCategory } from "@/analysis/program";
import {
  CallExpression,
  Node,
  ObjectLiteralExpression,
  PropertyAssignment,
  SourceFile,
  VariableDeclaration,
} from "ts-morph";

export type SemanticEntity = {
  name: string;
  path: string;
  node: ObjectLiteralExpression;
  parent?: SemanticEntity;
  children: Map<string, SemanticEntity>;
  collections: Map<string, SemanticCollection>;
  stateFields: Map<string, StateFieldCategory>;
  componentFields: Map<string, Map<string, StateFieldCategory>>;
  sections: {
    children?: ObjectLiteralExpression;
    components?: ObjectLiteralExpression;
    fsm?: ObjectLiteralExpression;
    onStart?: ObjectLiteralExpression;
    state?: ObjectLiteralExpression;
    onUpdate?: ObjectLiteralExpression;
  };
};

export type SemanticCollection = {
  name: string;
  path: string;
  call: CallExpression;
};

export type NamedValue<Name extends string = string> = {
  name: Name;
  property: PropertyAssignment;
};

export type SemanticProgram = {
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
  root: SemanticEntity;
  topLevelDeclarations: Partial<Record<TopLevelObjectNames, VariableDeclaration>>;
  prefabs: Map<string, NamedValue>;
  models: Map<string, NamedValue>;
  sounds: Map<string, NamedValue>;
  sprites: Map<string, NamedValue>;
  tutorials?: VariableDeclaration;
  config?: ObjectLiteralExpression;
};

const TOP_LEVEL_NAMES = [ROOT, PREFABS, SPRITES, SOUNDS, TUTORIALS, MODELS, CONFIG] as const;

export const buildSemanticProgram = (
  sourceFile: SourceFile,
  analysis: ProgramAnalysis,
): SemanticProgram | undefined => {
  const declarations = collectTopLevelDeclarations(sourceFile);
  const rootDeclaration = declarations[ROOT];
  const rootInitializer = rootDeclaration?.getInitializer();
  if (!rootInitializer || !Node.isObjectLiteralExpression(rootInitializer)) {
    return undefined;
  }

  const program: SemanticProgram = {
    sourceFile,
    analysis,
    root: undefined as never,
    topLevelDeclarations: declarations,
    prefabs: collectNamedObjectMap(declarations[PREFABS]),
    models: collectNamedObjectMap(declarations[MODELS]),
    sounds: collectNamedObjectMap(declarations[SOUNDS]),
    sprites: collectNamedObjectMap(declarations[SPRITES]),
    tutorials: declarations[TUTORIALS],
    config: getObjectLiteralInitializer(declarations[CONFIG]),
  };

  program.root = buildSemanticEntity({
    name: ROOT,
    path: ROOT,
    node: rootInitializer,
    analysis,
  });

  return program;
};

function collectTopLevelDeclarations(
  sourceFile: SourceFile,
): Partial<Record<TopLevelObjectNames, VariableDeclaration>> {
  const declarations: Partial<Record<TopLevelObjectNames, VariableDeclaration>> = {};

  for (const statement of sourceFile.getStatements()) {
    if (!Node.isVariableStatement(statement)) {
      continue;
    }

    for (const declaration of statement.getDeclarations()) {
      const name = declaration.getName();
      if ((TOP_LEVEL_NAMES as readonly string[]).includes(name)) {
        declarations[name as TopLevelObjectNames] = declaration;
      }
    }
  }

  return declarations;
}

function collectNamedObjectMap(
  declaration: VariableDeclaration | undefined,
): Map<string, NamedValue> {
  const namedValues = new Map<string, NamedValue>();
  const initializer = declaration?.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    return namedValues;
  }

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    namedValues.set(property.getName(), {
      name: property.getName(),
      property,
    });
  }

  return namedValues;
}

function getObjectLiteralInitializer(
  declaration: VariableDeclaration | undefined,
): ObjectLiteralExpression | undefined {
  const initializer = declaration?.getInitializer();
  return initializer && Node.isObjectLiteralExpression(initializer) ? initializer : undefined;
}

function buildSemanticEntity({
  name,
  path,
  node,
  analysis,
  parent,
}: {
  name: string;
  path: string;
  node: ObjectLiteralExpression;
  analysis: ProgramAnalysis;
  parent?: SemanticEntity;
}): SemanticEntity {
  const entityInfo = analysis.entitiesByName.get(name);
  const entity: SemanticEntity = {
    name,
    path,
    node,
    parent,
    children: new Map(),
    collections: new Map(),
    stateFields: new Map(entityInfo?.stateFields ?? []),
    componentFields: new Map(
      [...(entityInfo?.componentFields ?? new Map())].map(([componentName, fields]) => [
        componentName,
        new Map(fields),
      ]),
    ),
    sections: {
      children: getEntitySection(node, "children"),
      components: getEntitySection(node, "components"),
      fsm: getEntitySection(node, "fsm"),
      onStart: getEntitySection(node, "onStart"),
      state: getEntitySection(node, "state"),
      onUpdate: getEntitySection(node, "onUpdate"),
    },
  };

  const childrenSection = entity.sections.children;
  if (!childrenSection) {
    return entity;
  }

  for (const property of childrenSection.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const childName = property.getName();
    const childInitializer = property.getInitializer();
    if (!childInitializer || !Node.isObjectLiteralExpression(childInitializer)) {
      if (
        childInitializer &&
        Node.isCallExpression(childInitializer) &&
        Node.isIdentifier(childInitializer.getExpression()) &&
        childInitializer.getExpression().getText() === "collection"
      ) {
        entity.collections.set(childName, {
          name: childName,
          path: `${path}.children.${childName}`,
          call: childInitializer,
        });
      }
      continue;
    }

    const child = buildSemanticEntity({
      name: childName,
      path: `${path}.children.${childName}`,
      node: childInitializer,
      analysis,
      parent: entity,
    });
    entity.children.set(childName, child);
  }

  return entity;
}

function getEntitySection(
  entityNode: ObjectLiteralExpression,
  sectionName: string,
): ObjectLiteralExpression | undefined {
  for (const property of entityNode.getProperties()) {
    if (!Node.isPropertyAssignment(property) || property.getName() !== sectionName) {
      continue;
    }

    const initializer = property.getInitializer();
    if (initializer && Node.isObjectLiteralExpression(initializer)) {
      return initializer;
    }
  }

  return undefined;
}
