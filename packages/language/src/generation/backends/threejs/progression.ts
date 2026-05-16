import type { ThreeJsGenerationState } from "./shared";

export function hasProgressionSystems(state: ThreeJsGenerationState): boolean {
  return state.progressionRules.length > 0;
}

export function generateProgressionDeclarations(state: ThreeJsGenerationState): string {
  if (!hasProgressionSystems(state)) {
    return "";
  }

  return `const __progressionBuildZoneQuery = defineQuery([__ProgressionBuildZone, RuntimeFlags]);`;
}

export function generateProgressionDispatcher(state: ThreeJsGenerationState): string {
  if (!hasProgressionSystems(state)) {
    return "";
  }

  const cases = state.progressionRules
    .map((rule) => {
      const lines: string[] = [];
      for (const system of rule.systems) {
        switch (system.kind) {
          case "completeBuild":
            lines.push(
              `if (!${rule.completeStore}[${rule.entityBinding}] && ${rule.progressStore}[${rule.entityBinding}] >= ${rule.goalStore}[${rule.entityBinding}]) {`,
              `  ${rule.completeStore}[${rule.entityBinding}] = true;`,
              `}`,
            );
            break;
          case "revealOnComplete":
            lines.push(
              `RuntimeFlags.visible[${system.target}] = ${rule.completeStore}[${rule.entityBinding}] ? 1 : 0;`,
            );
            break;
          case "unlockOnComplete":
            lines.push(
              `if (${rule.completeStore}[${rule.entityBinding}]) {`,
              `  ${rule.unlockTargetStores[system.target] ?? `${system.target}_state.${system.targetBinding}`}[${system.target}] = true;`,
              `}`,
            );
            break;
        }
      }

      return `case ${rule.entityBinding}: {\n${indent(lines)}\n  break;\n}`;
    })
    .join("\n");

  return [
    `__addFrameSystem(() => {`,
    `  for (const entity of __progressionBuildZoneQuery(world)) {`,
    `    if (RuntimeFlags.alive[entity] !== 1) continue;`,
    `    switch (entity) {`,
    indent(cases.split("\n")),
    `    }`,
    `  }`,
    `});`,
  ].join("\n");
}

function indent(lines: string[] | string): string {
  const source = Array.isArray(lines) ? lines : [lines];
  return source
    .filter(Boolean)
    .map((line) => `      ${line}`)
    .join("\n");
}
