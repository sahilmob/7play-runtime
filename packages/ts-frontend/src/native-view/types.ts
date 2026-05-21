import type { SourceFile } from "ts-morph";

export type SyntheticRangeMapping = {
  sourceFile: SourceFile;
  sourceLength: number;
  sourceStart: number;
  syntheticEnd: number;
  syntheticStart: number;
};

export type SyntheticDeclarativeModule = {
  mappings: SyntheticRangeMapping[];
  text: string;
};

export type BuildSyntheticDeclarativeModuleOptions = {
  preserveFunctionBodies?: boolean;
  runtimeTypesModuleSpecifier?: string;
};

export type RemappedTextSpan = {
  length: number;
  start: number;
};
