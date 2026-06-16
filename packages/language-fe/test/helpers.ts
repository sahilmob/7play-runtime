import { Project, ts } from "ts-morph";

import { Component } from "@/types/compile-ctx";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";
import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

export const createAnalysis = () => {
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
  });
  const runtimeTypes = project.createSourceFile(RUNTIME_TYPES_FILE_NAME, rawRuntimeTypes, {
    overwrite: true,
  });
  project.resolveSourceFileDependencies();

  return {
    project,
    runtimeTypes,
    entitiesNames: new Set<string>(),
    diagnostics: [] as ts.Diagnostic[],
    topLevelDeclarations: new Set<TopLevelDeclaration>(),
    componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
  };
};
