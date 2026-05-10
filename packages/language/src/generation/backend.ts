import type { GenerationBackend, GenerationBackendKind } from "@/generation/types";
import { kaplayBackend } from "@/generation/backends/kaplay";

const backends: Record<GenerationBackendKind, GenerationBackend> = {
  kaplay: kaplayBackend,
};

export function resolveGenerationBackend(
  kind: GenerationBackendKind = "kaplay",
): GenerationBackend {
  return backends[kind];
}
