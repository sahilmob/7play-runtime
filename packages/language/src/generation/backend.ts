import type { GenerationBackend, GenerationBackendKind } from "@/generation/types";
import { kaplayBackend } from "@/generation/backends/kaplay";
import { playcanvasBackend } from "@/generation/backends/playcanvas";
import { threejsBackend } from "@/generation/backends/threejs";

const backends: Record<GenerationBackendKind, GenerationBackend> = {
  kaplay: kaplayBackend,
  playcanvas: playcanvasBackend,
  threejs: threejsBackend,
};

export function resolveGenerationBackend(
  kind: GenerationBackendKind = "kaplay",
): GenerationBackend {
  return backends[kind];
}
