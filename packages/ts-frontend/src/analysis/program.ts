import { PREFABS, ROOT, SOUNDS, SPRITES } from "@/lib/constants";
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
  fsmContextFields: Map<string, StateFieldCategory>;
  fsmStateNames: Set<string>;
  fsmEventNames: Set<string>;
  componentFields: Map<string, Map<string, StateFieldCategory>>;
};

export type CollectionInfo = {
  name: string;
  path: string;
  itemEntityName?: string;
  itemStateFields: Map<string, StateFieldCategory>;
  itemFsmContextFields: Map<string, StateFieldCategory>;
  itemFsmStateNames: Set<string>;
  itemFsmEventNames: Set<string>;
  itemComponentFields: Map<string, Map<string, StateFieldCategory>>;
};

export type ProgramAnalysis = {
  entityNames: Set<string>;
  topLevelNames: Set<string>;
  entitiesByName: Map<string, EntityInfo>;
  collectionNames: Set<string>;
  collectionsByName: Map<string, CollectionInfo>;
  prefabNames: Set<string>;
  prefabStateFieldsByName: Map<string, Map<string, StateFieldCategory>>;
  prefabFsmContextFieldsByName: Map<string, Map<string, StateFieldCategory>>;
  prefabFsmStateNamesByName: Map<string, Set<string>>;
  prefabFsmEventNamesByName: Map<string, Set<string>>;
  prefabComponentFieldsByName: Map<string, Map<string, Map<string, StateFieldCategory>>>;
  spriteNames: Set<string>;
  soundNames: Set<string>;
};

export const analyzeProgram = (nodes: Node<ts.Node>[]): ProgramAnalysis => {
  const analysis: ProgramAnalysis = {
    entityNames: new Set([ROOT]),
    topLevelNames: new Set(),
    entitiesByName: new Map(),
    collectionNames: new Set(),
    collectionsByName: new Map(),
    prefabNames: new Set(),
    prefabStateFieldsByName: new Map(),
    prefabFsmContextFieldsByName: new Map(),
    prefabFsmStateNamesByName: new Map(),
    prefabFsmEventNamesByName: new Map(),
    prefabComponentFieldsByName: new Map(),
    spriteNames: new Set(),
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
      collectPrefabStateFields(initializer, analysis.prefabStateFieldsByName);
      collectPrefabFsmContextFields(initializer, analysis.prefabFsmContextFieldsByName);
      collectPrefabFsmStateNames(initializer, analysis.prefabFsmStateNamesByName);
      collectPrefabFsmEventNames(initializer, analysis.prefabFsmEventNamesByName);
      collectPrefabComponentFields(initializer, analysis.prefabComponentFieldsByName);
      return;
    case SOUNDS:
      collectNamedObjectEntries(initializer, analysis.soundNames);
      return;
    case SPRITES:
      collectNamedObjectEntries(initializer, analysis.spriteNames);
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
  const fsmContextFields = collectFsmContextFieldCategories(entity);
  const fsmStateNames = collectFsmStateNames(entity);
  const fsmEventNames = collectFsmEventNames(entity);
  const componentFields = collectCustomComponentFieldCategories(entity);

  analysis.entityNames.add(name);
  analysis.entitiesByName.set(name, {
    name,
    path,
    node: entity,
    parentName,
    childNames,
    stateFields,
    fsmContextFields,
    fsmStateNames,
    fsmEventNames,
    componentFields,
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
      continue;
    }

    if (isCollectionCall(childInitializer)) {
      const collectionInfo = buildCollectionInfo({
        name: childName,
        path: `${path}.children.${childName}`,
        initializer: childInitializer,
        analysis,
      });
      if (collectionInfo) {
        analysis.collectionNames.add(childName);
        analysis.collectionsByName.set(childName, collectionInfo);
      }
    }
  }
};

const collectPrefabStateFields = (
  objectLiteral: ObjectLiteralExpression,
  target: Map<string, Map<string, StateFieldCategory>>,
) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    target.set(property.getName(), collectStateFieldCategories(initializer));
  }
};

const collectPrefabFsmContextFields = (
  objectLiteral: ObjectLiteralExpression,
  target: Map<string, Map<string, StateFieldCategory>>,
) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    target.set(property.getName(), collectFsmContextFieldCategories(initializer));
  }
};

const collectPrefabFsmStateNames = (
  objectLiteral: ObjectLiteralExpression,
  target: Map<string, Set<string>>,
) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    target.set(property.getName(), collectFsmStateNames(initializer));
  }
};

const collectPrefabFsmEventNames = (
  objectLiteral: ObjectLiteralExpression,
  target: Map<string, Set<string>>,
) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    target.set(property.getName(), collectFsmEventNames(initializer));
  }
};

const collectPrefabComponentFields = (
  objectLiteral: ObjectLiteralExpression,
  target: Map<string, Map<string, Map<string, StateFieldCategory>>>,
) => {
  for (const property of objectLiteral.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    target.set(property.getName(), collectCustomComponentFieldCategories(initializer));
  }
};

const buildCollectionInfo = ({
  name,
  path,
  initializer,
  analysis,
}: {
  name: string;
  path: string;
  initializer: Expression;
  analysis: ProgramAnalysis;
}): CollectionInfo | undefined => {
  if (!Node.isCallExpression(initializer) || !Node.isIdentifier(initializer.getExpression())) {
    return undefined;
  }
  if (initializer.getExpression().getText() !== "collection") {
    return undefined;
  }

  const target = initializer.getArguments()[0];
  const itemEntityName =
    target && Node.isExpression(target) ? resolveCollectionTargetEntityName(target) : undefined;
  const itemStateFields = itemEntityName
    ? new Map(analysis.prefabStateFieldsByName.get(itemEntityName) ?? [])
    : new Map<string, StateFieldCategory>();
  const itemFsmContextFields = itemEntityName
    ? new Map(analysis.prefabFsmContextFieldsByName.get(itemEntityName) ?? [])
    : new Map<string, StateFieldCategory>();
  const itemFsmStateNames = itemEntityName
    ? new Set(analysis.prefabFsmStateNamesByName.get(itemEntityName) ?? [])
    : new Set<string>();
  const itemFsmEventNames = itemEntityName
    ? new Set(analysis.prefabFsmEventNamesByName.get(itemEntityName) ?? [])
    : new Set<string>();
  const itemComponentFields = itemEntityName
    ? new Map<string, Map<string, StateFieldCategory>>(
        [...(analysis.prefabComponentFieldsByName.get(itemEntityName) ?? new Map())].map(
          ([componentName, fields]) => [componentName, new Map(fields)],
        ),
      )
    : new Map<string, Map<string, StateFieldCategory>>();

  return {
    name,
    path,
    itemEntityName,
    itemStateFields,
    itemFsmContextFields,
    itemFsmStateNames,
    itemFsmEventNames,
    itemComponentFields,
  };
};

function collectCustomComponentFieldCategories(
  entity: ObjectLiteralExpression,
): Map<string, Map<string, StateFieldCategory>> {
  const componentsProperty = entity
    .getProperties()
    .find(
      (property): property is PropertyAssignment =>
        Node.isPropertyAssignment(property) && property.getName() === "components",
    );
  const componentsInitializer = componentsProperty?.getInitializer();
  if (!componentsInitializer || !Node.isObjectLiteralExpression(componentsInitializer)) {
    return new Map();
  }

  const componentFields = new Map<string, Map<string, StateFieldCategory>>();

  for (const property of componentsInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const componentName = property.getName();
    if (
      componentName in
      {
        animate: true,
        draggable: true,
        joystick: true,
        raycastable: true,
        droppable: true,
        model: true,
        tint: true,
        pos: true,
        space: true,
        size: true,
        anchor: true,
        text: true,
        follow: true,
        pathFollow: true,
        sprite: true,
        rotate: true,
        scale: true,
        visible: true,
      }
    ) {
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
      continue;
    }

    const fields = new Map<string, StateFieldCategory>();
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
        inferProgramStateFieldCategory(fieldInitializer) ?? "structured",
      );
    }

    componentFields.set(componentName, fields);
  }

  return componentFields;
}

const resolveCollectionTargetEntityName = (target: Expression | undefined): string | undefined => {
  if (!target) {
    return undefined;
  }
  if (Node.isIdentifier(target)) {
    return target.getText();
  }
  if (
    Node.isPropertyAccessExpression(target) &&
    Node.isIdentifier(target.getExpression()) &&
    target.getExpression().getText() === PREFABS
  ) {
    return target.getName();
  }
  return undefined;
};

const isCollectionCall = (expression: Expression | undefined): expression is Expression =>
  !!expression &&
  Node.isCallExpression(expression) &&
  Node.isIdentifier(expression.getExpression()) &&
  expression.getExpression().getText() === "collection";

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
    const category = initializer ? inferProgramStateFieldCategory(initializer) : null;
    if (category) {
      stateFields.set(property.getName(), category);
    }
  }

  return stateFields;
};

const collectFsmContextFieldCategories = (
  entity: ObjectLiteralExpression,
): Map<string, StateFieldCategory> => {
  const fields = new Map<string, StateFieldCategory>();
  const fsmProperty = entity
    .getChildrenOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "fsm");
  const fsmInitializer = fsmProperty?.getInitializer();
  if (!fsmInitializer || !Node.isObjectLiteralExpression(fsmInitializer)) {
    return fields;
  }
  const contextProperty = fsmInitializer
    .getChildrenOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "context");
  const contextInitializer = contextProperty?.getInitializer();
  if (!contextInitializer || !Node.isObjectLiteralExpression(contextInitializer)) {
    return fields;
  }
  for (const property of contextInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const initializer = property.getInitializer();
    const category = initializer ? inferProgramStateFieldCategory(initializer) : null;
    if (category) {
      fields.set(property.getName(), category);
    }
  }

  return fields;
};

const collectFsmStateNames = (entity: ObjectLiteralExpression): Set<string> => {
  const stateNames = new Set<string>();
  const statesInitializer = getFsmStatesInitializer(entity);
  if (!statesInitializer) {
    return stateNames;
  }

  for (const property of statesInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    stateNames.add(property.getName());
  }

  return stateNames;
};

const collectFsmEventNames = (entity: ObjectLiteralExpression): Set<string> => {
  const eventNames = new Set<string>();
  const statesInitializer = getFsmStatesInitializer(entity);
  if (!statesInitializer) {
    return eventNames;
  }

  for (const stateProperty of statesInitializer.getProperties()) {
    if (!Node.isPropertyAssignment(stateProperty)) {
      continue;
    }
    const transitions = stateProperty.getInitializer();
    if (!transitions || !Node.isObjectLiteralExpression(transitions)) {
      continue;
    }
    for (const transitionProperty of transitions.getProperties()) {
      if (!Node.isPropertyAssignment(transitionProperty)) {
        continue;
      }
      eventNames.add(transitionProperty.getName());
    }
  }

  return eventNames;
};

const getFsmStatesInitializer = (
  entity: ObjectLiteralExpression,
): ObjectLiteralExpression | null => {
  const fsmProperty = entity
    .getChildrenOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "fsm");
  const fsmInitializer = fsmProperty?.getInitializer();
  if (!fsmInitializer || !Node.isObjectLiteralExpression(fsmInitializer)) {
    return null;
  }
  const statesProperty = fsmInitializer
    .getChildrenOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "states");
  const statesInitializer = statesProperty?.getInitializer();
  if (!statesInitializer || !Node.isObjectLiteralExpression(statesInitializer)) {
    return null;
  }
  return statesInitializer;
};

const inferProgramStateFieldCategory = (expression: Expression): StateFieldCategory | null => {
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
