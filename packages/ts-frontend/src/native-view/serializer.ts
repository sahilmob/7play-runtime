import {
  CONFIG,
  MODELS,
  PREFABS,
  ROOT,
  SOUNDS,
  SPRITES,
  TOP_LEVEL_DECLARATION_IDENTIFIERS,
  TUTORIALS,
} from "@/lib/constants";
import {
  ENTITY_FIELD_SCHEMA,
  EVENT_KEY_SET,
  EVENT_SPECS,
  TOP_LEVEL_DECLARATIVE_SCHEMA,
} from "@/runtime-types";
import type { TopLevelObjectNames } from "@/runtime-types";
import { Node, ObjectLiteralElementLike, ObjectLiteralExpression, SourceFile, ts } from "ts-morph";

import type { BuildSyntheticDeclarativeModuleOptions, SyntheticDeclarativeModule } from "./types";
import { SyntheticWriter } from "./writer";

const TOP_LEVEL_TYPE_NAMES = {
  [ROOT]: "Entity",
  [PREFABS]: "PrefabMap",
  [SPRITES]: "SpriteMap",
  [SOUNDS]: "SoundMap",
  [TUTORIALS]: "TutorialList",
  [MODELS]: "ModelMap",
  [CONFIG]: "Config",
} as const;

const TYPE_IMPORTS = [...new Set(Object.values(TOP_LEVEL_TYPE_NAMES))].sort();

export const buildSyntheticDeclarativeModule = (
  sourceFile: SourceFile,
  options: BuildSyntheticDeclarativeModuleOptions = {},
): SyntheticDeclarativeModule => {
  const writer = new SyntheticWriter();
  let hasDeclarations = false;
  const runtimeTypesModuleSpecifier = options.runtimeTypesModuleSpecifier ?? "./runtime-types";
  const preserveFunctionBodies = options.preserveFunctionBodies ?? false;

  writer.append(
    `import type { ${TYPE_IMPORTS.join(", ")} } from "${runtimeTypesModuleSpecifier}";\n\n`,
  );

  for (const statement of sourceFile.getStatements()) {
    if (!Node.isVariableStatement(statement)) {
      continue;
    }

    for (const declaration of statement.getDeclarations()) {
      const name = declaration.getName();
      if (!TOP_LEVEL_DECLARATION_IDENTIFIERS.has(name as TopLevelObjectNames)) {
        continue;
      }

      const topLevelName = name as TopLevelObjectNames;
      const typeName = TOP_LEVEL_TYPE_NAMES[topLevelName];
      const initializer = declaration.getInitializer();
      if (!typeName || !initializer) {
        continue;
      }

      hasDeclarations = true;
      writer.append(`const ${name}: ${typeName} = `);
      serializeDeclarativeValue(
        writer,
        TOP_LEVEL_DECLARATIVE_SCHEMA[topLevelName],
        initializer,
        preserveFunctionBodies,
      );
      writer.append(";\n");
    }
  }

  if (!hasDeclarations) {
    return { text: "", mappings: [] };
  }

  return writer.toModule();
};

const serializeDeclarativeValue = (
  writer: SyntheticWriter,
  kind: string | undefined,
  node: Node,
  preserveFunctionBodies = false,
) => {
  switch (kind) {
    case "entity":
      serializeEntityLike(writer, node, preserveFunctionBodies);
      return;
    case "entity-map":
      serializeEntityMap(writer, node, preserveFunctionBodies);
      return;
    case "state-map":
      if (Node.isObjectLiteralExpression(node)) {
        serializeStateObject(writer, node);
        return;
      }
      break;
    case "component-map":
      if (Node.isObjectLiteralExpression(node)) {
        serializeComponentsObject(writer, node);
        return;
      }
      break;
    case "event-map":
      serializeEventsObject(writer, node, preserveFunctionBodies);
      return;
    case "system-map":
      serializeSystemsObject(writer, node, preserveFunctionBodies);
      return;
  }

  writer.append(node.getText(), node);
};

const serializeEntityLike = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  if (!Node.isObjectLiteralExpression(node)) {
    writer.append(node.getText(), node);
    return;
  }

  serializeEntityObject(writer, node, preserveFunctionBodies);
};

const serializeEntityMap = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  serializeObjectNode(writer, node, (property) =>
    serializePropertyValue(writer, property, (child) =>
      serializeEntityLike(writer, child, preserveFunctionBodies),
    ),
  );
};

const serializeEntityObject = (
  writer: SyntheticWriter,
  objectLiteral: ObjectLiteralExpression,
  preserveFunctionBodies = false,
) => {
  serializeObjectLiteral(writer, objectLiteral, (property) => {
    if (!Node.isPropertyAssignment(property)) {
      writer.append(property.getText(), property);
      return;
    }

    const key = property.getName();
    const initializer = property.getInitializer();
    if (!initializer) {
      writer.append(property.getText(), property);
      return;
    }

    serializePropertyPrefix(writer, property);
    serializeDeclarativeValue(
      writer,
      ENTITY_FIELD_SCHEMA[key as keyof typeof ENTITY_FIELD_SCHEMA],
      initializer,
      preserveFunctionBodies,
    );
  });
};

const serializeStateObject = (writer: SyntheticWriter, objectLiteral: ObjectLiteralExpression) => {
  serializeObjectLiteral(writer, objectLiteral, (property) =>
    serializePropertyValue(writer, property, (value) => serializeStateValue(writer, value)),
  );
};

const serializeStateValue = (writer: SyntheticWriter, node: Node) => {
  if (isStaticStructuralExpression(node)) {
    writer.append(node.getText(), node);
    return;
  }

  writer.append("undefined as any", node);
};

const serializeComponentsObject = (
  writer: SyntheticWriter,
  objectLiteral: ObjectLiteralExpression,
) => {
  serializeObjectLiteral(writer, objectLiteral, (property) => {
    if (!Node.isPropertyAssignment(property)) {
      writer.append(property.getText(), property);
      return;
    }

    const initializer = property.getInitializer();
    if (!initializer) {
      writer.append(property.getText(), property);
      return;
    }

    serializePropertyPrefix(writer, property);
    if (!Node.isObjectLiteralExpression(initializer)) {
      serializeComponentOptionValue(writer, initializer);
      return;
    }

    serializeObjectLiteral(writer, initializer, (option) =>
      serializePropertyValue(writer, option, (value) =>
        serializeComponentOptionValue(writer, value),
      ),
    );
  });
};

const serializeEventsObject = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  serializeObjectNode(writer, node, (property) =>
    serializePropertyValue(writer, property, (value) =>
      serializeEventValue(writer, value, preserveFunctionBodies),
    ),
  );
};

const serializeEventValue = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  if (!Node.isCallExpression(node)) {
    writer.append(node.getText(), node);
    return;
  }

  const callee = node.getExpression();
  if (!Node.isIdentifier(callee)) {
    writer.append(node.getText(), node);
    return;
  }

  const helperName = callee.getText();
  if (!EVENT_KEY_SET.has(helperName)) {
    writer.append(node.getText(), node);
    return;
  }

  const eventSpec = EVENT_SPECS[helperName as keyof typeof EVENT_SPECS];
  const callbackStartIndex = Math.max(0, node.getArguments().length - eventSpec.callbackArgs);

  writer.append(helperName, callee);
  writer.append("(");
  node.getArguments().forEach((arg, index) => {
    if (index > 0) {
      writer.append(", ");
    }

    if (index >= callbackStartIndex) {
      serializeFunctionLikeValue(writer, arg, preserveFunctionBodies);
      return;
    }

    if (index < eventSpec.targetArgs) {
      writer.append("undefined as any", arg);
      return;
    }

    writer.append(arg.getText(), arg);
  });
  writer.append(")");
};

const serializeSystemsObject = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  serializeObjectNode(writer, node, (property) => {
    if (Node.isMethodDeclaration(property)) {
      if (preserveFunctionBodies) {
        writer.append(property.getText(), property);
        return;
      }

      serializePropertyPrefix(writer, property);
      writer.append("() => undefined", property);
      return;
    }

    serializePropertyValue(writer, property, (value) =>
      serializeFunctionLikeValue(writer, value, preserveFunctionBodies),
    );
  });
};

const serializeFunctionLikeValue = (
  writer: SyntheticWriter,
  node: Node,
  preserveFunctionBodies = false,
) => {
  if (Node.isArrowFunction(node) || Node.isFunctionExpression(node)) {
    if (preserveFunctionBodies) {
      writer.append(node.getText(), node);
      return;
    }

    writer.append("() => undefined", node);
    return;
  }

  writer.append(node.getText(), node);
};

const serializeComponentOptionValue = (writer: SyntheticWriter, node: Node) => {
  if (isStaticStructuralExpression(node)) {
    writer.append(node.getText(), node);
    return;
  }

  writer.append("undefined as any", node);
};

const serializeObjectNode = (
  writer: SyntheticWriter,
  node: Node,
  propertySerializer: (property: ObjectLiteralElementLike) => void,
) => {
  if (!Node.isObjectLiteralExpression(node)) {
    writer.append(node.getText(), node);
    return;
  }

  serializeObjectLiteral(writer, node, propertySerializer);
};

const serializeObjectLiteral = (
  writer: SyntheticWriter,
  objectLiteral: ObjectLiteralExpression,
  propertySerializer: (property: ObjectLiteralElementLike) => void,
) => {
  writer.append("{", objectLiteral);
  objectLiteral.getProperties().forEach((property, index) => {
    if (index > 0) {
      writer.append(", ");
    }
    propertySerializer(property);
  });
  writer.append("}", objectLiteral);
};

const serializePropertyValue = (
  writer: SyntheticWriter,
  property: ObjectLiteralElementLike,
  valueSerializer: (node: Node) => void,
) => {
  if (!Node.isPropertyAssignment(property)) {
    writer.append(property.getText(), property);
    return;
  }

  const initializer = property.getInitializer();
  if (!initializer) {
    writer.append(property.getText(), property);
    return;
  }

  serializePropertyPrefix(writer, property);
  valueSerializer(initializer);
};

const serializePropertyPrefix = (writer: SyntheticWriter, property: { getNameNode(): Node }) => {
  writer.append(property.getNameNode().getText(), property.getNameNode());
  writer.append(": ");
};

const isStaticStructuralExpression = (node: Node) =>
  Node.isStringLiteral(node) ||
  Node.isNoSubstitutionTemplateLiteral(node) ||
  Node.isNumericLiteral(node) ||
  node.getKind() === ts.SyntaxKind.TrueKeyword ||
  node.getKind() === ts.SyntaxKind.FalseKeyword ||
  (Node.isPrefixUnaryExpression(node) &&
    node.getOperatorToken() === ts.SyntaxKind.MinusToken &&
    Node.isNumericLiteral(node.getOperand())) ||
  Node.isObjectLiteralExpression(node) ||
  Node.isArrayLiteralExpression(node) ||
  Node.isCallExpression(node);
