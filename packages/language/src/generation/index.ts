import type { Program } from "@/generated/ast";
import { resolveGenerationBackend } from "@/generation/backend";
import type { GenerateOptions } from "@/generation/types";

export function generate(
  program: Program,
  filePath: string,
  destination: string | undefined,
  options: GenerateOptions = {},
): string {
  const backend = resolveGenerationBackend(options.backend);

  return backend.generateProgram(program, {
    filePath,
    destination,
    options,
  });
}
