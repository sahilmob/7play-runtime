import { Node, PropertyName } from "ts-morph";

export const getCleanNodeName = (nameNode: PropertyName) => {
  return Node.isStringLiteral(nameNode) ? nameNode.getLiteralValue() : nameNode.getText();
};

export const getBaseTypeText = (node: Node) => {
  const type = node.getType();
  const isLiteralType =
    type.isLiteral() || type.isBooleanLiteral() || type.isBigIntLiteral() || type.isEnumLiteral();

  if (isLiteralType) {
    return type.getBaseTypeOfLiteralType().getText(node);
  }

  return type.getText(node);
};
