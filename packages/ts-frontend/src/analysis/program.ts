import { PREFABS, ROOT, SOUNDS } from "@/lib/constants";
import {
  Expression,
  Node,
  ObjectLiteralExpression,
  PropertyAssignment,
  SyntaxKind,
  ts,
  VariableDeclaration,
  VariableStatement,
} from "ts-morph";

export type StateFieldCategory = "scalar" | "boolean" | "string" | "structured";

export type EntityInfo = {
  name: string;
  path: string;
  node: ObjectLiteralExpression;
  parentName?: string;
  childNames: string[];
  stateFields: Map<string, StateFieldCategory>;
};

export type ProgramAnalysis = {
  entityNames: Set<string>;
  topLevelNames: Set<string>;
  entitiesByName: Map<string, EntityInfo>;
  prefabNames: Set<string>;
  soundNames: Set<string>;
};

export const analyzeProgram = (nodes: Node<ts.Node>[]): ProgramAnalysis => {
  const analysis: ProgramAnalysis = {
    entityNames: new Set([ROOT]),
    topLevelNames: new Set(),
    entitiesByName: new Map(),
    prefabNames: new Set(),
    soundNames: new Set(),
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

  switch (declaration.getName()) {
    case ROOT:
      collectEntityInfo({
        entity: initializer,
        name: ROOT,
        path: ROOT,
        analysis,
      });
      return;
    case PREFABS:
      collectNamedObjectEntries(initializer, analysis.prefabNames);
      return;
    case SOUNDS:
      collectNamedObjectEntries(initializer, analysis.soundNames);
      return;
  }
};

const collectNamedObjectEntries = (objectLiteral: ObjectLiteralExpression, target: Set<string>) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    target.add(property.getName());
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
  const stateFields = collectStateFieldCategories(entity);

  analysis.entityNames.add(name);
  analysis.entitiesByName.set(name, {
    name,
    path,
    node: entity,
    parentName,
    childNames,
    stateFields,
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

const collectStateFieldCategories = (
  entity: ObjectLiteralExpression,
): Map<string, StateFieldCategory> => {
  const stateFields = new Map<string, StateFieldCategory>();
  const stateProperty = entity
    .getChildrenOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "state");

  const stateInitializer = stateProperty?.getInitializer();
  if (!stateInitializer || !Node.isObjectLiteralExpression(stateInitializer)) {
    return stateFields;
  }

  for (const property of stateInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    const category = initializer ? inferStateFieldCategory(initializer) : null;
    if (category) {
      stateFields.set(property.getName(), category);
    }
  }

  return stateFields;
};

const inferStateFieldCategory = (expression: Expression): StateFieldCategory | null => {
  if (Node.isStringLiteral(expression) || Node.isNoSubstitutionTemplateLiteral(expression)) {
    return "string";
  }

  if (
    expression.getKind() === ts.SyntaxKind.TrueKeyword ||
    expression.getKind() === ts.SyntaxKind.FalseKeyword
  ) {
    return "boolean";
  }

  if (Node.isNumericLiteral(expression)) {
    return "scalar";
  }

  if (
    Node.isPrefixUnaryExpression(expression) &&
    expression.getOperatorToken() === ts.SyntaxKind.MinusToken &&
    Node.isNumericLiteral(expression.getOperand())
  ) {
    return "scalar";
  }

  if (Node.isArrayLiteralExpression(expression) || Node.isObjectLiteralExpression(expression)) {
    return "structured";
  }

  if (
    Node.isCallExpression(expression) &&
    Node.isIdentifier(expression.getExpression()) &&
    (expression.getExpression().getText() === "vec2" ||
      expression.getExpression().getText() === "vec3")
  ) {
    return "structured";
  }

  return null;
};
