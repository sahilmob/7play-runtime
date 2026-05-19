import { ROOT } from "@/lib/constants";
import {
  Node,
  ObjectLiteralExpression,
  PropertyAssignment,
  ts,
  VariableDeclaration,
  VariableStatement,
} from "ts-morph";

export type EntityInfo = {
  name: string;
  path: string;
  node: ObjectLiteralExpression;
  parentName?: string;
  childNames: string[];
};

export type ProgramAnalysis = {
  entityNames: Set<string>;
  topLevelNames: Set<string>;
  entitiesByName: Map<string, EntityInfo>;
};

export const analyzeProgram = (nodes: Node<ts.Node>[]): ProgramAnalysis => {
  const analysis: ProgramAnalysis = {
    entityNames: new Set([ROOT]),
    topLevelNames: new Set(),
    entitiesByName: new Map(),
  };

  for (const node of nodes) {
    if (!Node.isVariableStatement(node)) {
      continue;
    }

    analyzeTopLevelVariableStatement(node, analysis);
  }

  return analysis;
};

const analyzeTopLevelVariableStatement = (node: VariableStatement, analysis: ProgramAnalysis) => {
  for (const declaration of node.getDeclarations()) {
    analysis.topLevelNames.add(declaration.getName());
    analyzeTopLevelInitializer(declaration, analysis);
  }
};

const analyzeTopLevelInitializer = (
  declaration: VariableDeclaration,
  analysis: ProgramAnalysis,
) => {
  const initializer = declaration.getInitializer();
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  if (declaration.getName() === ROOT) {
    collectEntityInfo({
      entity: initializer,
      name: ROOT,
      path: ROOT,
      analysis,
    });
  }
};

const collectEntityInfo = ({
  entity,
  name,
  path,
  analysis,
  parentName,
}: {
  entity: ObjectLiteralExpression;
  name: string;
  path: string;
  analysis: ProgramAnalysis;
  parentName?: string;
}) => {
  const childNames: string[] = [];

  analysis.entityNames.add(name);
  analysis.entitiesByName.set(name, {
    name,
    path,
    node: entity,
    parentName,
    childNames,
  });

  const childrenProperty = entity
    .getProperties()
    .find(
      (property): property is PropertyAssignment =>
        Node.isPropertyAssignment(property) && property.getName() === "children",
    );

  const childrenInitializer = childrenProperty?.getInitializer();
  if (!childrenInitializer || !Node.isObjectLiteralExpression(childrenInitializer)) {
    return;
  }

  for (const property of childrenInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const childName = property.getName();
    childNames.push(childName);

    const childInitializer = property.getInitializer();
    if (childInitializer && Node.isObjectLiteralExpression(childInitializer)) {
      collectEntityInfo({
        entity: childInitializer,
        name: childName,
        path: `${path}.children.${childName}`,
        analysis,
        parentName: name,
      });
    }
  }
};
