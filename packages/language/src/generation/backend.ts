import type { GenerationBackend, GenerationBackendKind } from "@/generation/types";
import { kaplayBackend } from "@/generation/backends/kaplay";
import { threejsBackend } from "@/generation/backends/threejs";

const backends: Record<GenerationBackendKind, GenerationBackend> = {
  kaplay: kaplayBackend,
  threejs: threejsBackend,
};

export function resolveGenerationBackend(
  kind: GenerationBackendKind = "kaplay",
): GenerationBackend {
  return backends[kind];
}
