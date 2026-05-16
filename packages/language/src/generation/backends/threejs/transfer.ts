import type { ThreeJsGenerationState } from "./shared";

export function hasTransferSystems(state: ThreeJsGenerationState): boolean {
  return state.collectRules.length > 0 || state.depositRules.length > 0;
}

export function generateTransferDeclarations(state: ThreeJsGenerationState): string {
  void state;
  return "";
}

export function generateTransferDispatcher(state: ThreeJsGenerationState): string {
  if (!hasTransferSystems(state)) {
    return "";
  }

  const collectRegistrations = state.collectRules
    .map((rule) => {
      const workerEntity = rule.system.worker;
      const amountLines = rule.amountStore
        ? `  amountStore: ${rule.amountStore},\n  amountIndex: ${workerEntity},\n`
        : "";
      return `__registerCollectRule(${rule.entityBinding}, {
${amountLines}  stockStore: ${rule.stockStore},
  stockIndex: ${rule.entityBinding},
  carriedStore: ${rule.carriedStore},
  carriedIndex: ${workerEntity},
  capacityStore: ${rule.capacityStore},
  capacityIndex: ${workerEntity},
});`;
    })
    .join("\n");

  const depositRegistrations = state.depositRules
    .map((rule) => {
      const workerEntity = rule.system.worker;
      return `__registerDepositRule(${rule.entityBinding}, {
  progressStore: ${rule.progressStore},
  progressIndex: ${rule.entityBinding},
  goalStore: ${rule.goalStore},
  goalIndex: ${rule.entityBinding},
  carriedStore: ${rule.carriedStore},
  carriedIndex: ${workerEntity},
});`;
    })
    .join("\n");

  return [collectRegistrations, depositRegistrations].filter(Boolean).join("\n");
}
