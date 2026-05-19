import path from "node:path";
import { Expression, SourceFile, ts, TypeAliasDeclaration } from "ts-morph";

import { COMPONENT_KEYS_LIST, SYSTEM_KEYS_LIST } from "@/lib/builtins";
import { ENTITY_KEYS_LIST, TOP_LEVEL_DECLARATION_IDENTIFIER_LIST } from "@/lib/constants";

export type System = {};
export type Event = {};
export type Component = {};
export type State = string | boolean | number;

export type Entity = {
  events?: Record<string, Event>;
  systems?: Record<string, System>;
  components?: Record<string, Component>;
  state?: Record<string, State>;
  children?: Record<string, Entity>;
};

export type TopLevelObjectNames = (typeof TOP_LEVEL_DECLARATION_IDENTIFIER_LIST)[number];

export type EntityKeys = (typeof ENTITY_KEYS_LIST)[number];

export type ComponentKeys = (typeof COMPONENT_KEYS_LIST)[number];

export type SystemKeys = (typeof SYSTEM_KEYS_LIST)[number];

type RuntimeTypeAssignmentCheckOptions = {
  runtimeTypes: SourceFile;
  expression: Expression;
  typeName: string;
  bindingName?: string;
  checkFileName?: string;
};

export const getRuntimeTypeAlias = (
  runtimeTypes: SourceFile,
  typeName: string,
): TypeAliasDeclaration => runtimeTypes.getTypeAliasOrThrow(typeName);

export const getRuntimeTypeShape = (runtimeTypes: SourceFile, typeName: string): string =>
  getRuntimeTypeAlias(runtimeTypes, typeName).getTypeNodeOrThrow().getText();

export const isAssignableToRuntimeType = ({
  runtimeTypes,
  expression,
  typeName,
  bindingName = "__value__",
  checkFileName = `__${typeName.toLowerCase()}-check__.ts`,
}: RuntimeTypeAssignmentCheckOptions): boolean => {
  const runtimeTypesDir = runtimeTypes.getDirectoryPath();
  const runtimeTypesBaseName = path.basename(runtimeTypes.getBaseName(), ".ts");
  const checkFilePath = path.join(runtimeTypesDir, checkFileName);
  const checkSource = `
      import type { ${typeName} } from "./${runtimeTypesBaseName}";

      const ${bindingName}: ${typeName} = ${expression.getText()};
    `;

  const project = expression.getProject();
  const checkFile = project.createSourceFile(checkFilePath, checkSource, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });
  const checkDiagnostics = project
    .getPreEmitDiagnostics()
    .map((diagnostic) => diagnostic.compilerObject)
    .filter((diagnostic) => diagnostic.file?.fileName === checkFile.getFilePath());

  return checkDiagnostics.length === 0;
};
