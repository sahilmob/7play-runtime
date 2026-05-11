import type { GenerationBackend, GenerationBackendKind } from "@/generation/types";
import { kaplayBackend } from "@/generation/backends/kaplay";
import { playcanvasBackend } from "@/generation/backends/playcanvas";

const backends: Record<GenerationBackendKind, GenerationBackend> = {
  kaplay: kaplayBackend,
  playcanvas: playcanvasBackend,
};

export function resolveGenerationBackend(
  kind: GenerationBackendKind = "kaplay",
): GenerationBackend {
  return backends[kind];
}
