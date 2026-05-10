import type { Program } from "@/generated/ast";

export type GenerationBackendKind = "kaplay";

export type GenerateOptions = {
  backend?: GenerationBackendKind;
};

export type GenerateArgs = {
  destination?: string;
  filePath: string;
  options: GenerateOptions;
};

export type GenerationBackend = {
  kind: GenerationBackendKind;
  generateProgram(program: Program, args: GenerateArgs): string;
};
