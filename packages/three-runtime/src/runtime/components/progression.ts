import { createStoreComponent, createTagComponent } from "../component-store";

export const ProgressionBuildZone = createTagComponent();
export const CollectSource = createStoreComponent({ queued: "ui8" });
export const DepositBuild = createStoreComponent({ queued: "ui8" });
export const CarrierState = createStoreComponent({ carried: "f32", capacity: "f32" });
export const CollectorState = createStoreComponent({ amount: "f32" });
export const SourceStockState = createStoreComponent({ stock: "f32" });
export const SourceRegrowthState = createStoreComponent({
  amount: "f32",
  delay: "f32",
  timer: "f32",
  depleted: "ui8",
});
export const BuildProgressState = createStoreComponent({
  progress: "f32",
  goal: "f32",
  complete: "ui8",
  hovered: "ui8",
});
export const ActivationState = createStoreComponent({ unlocked: "ui8" });

export type CollectRule = {
  amountStore?: { [index: number]: number };
  amountIndex?: number;
  stockStore: { [index: number]: number };
  stockIndex: number;
  carriedStore: { [index: number]: number };
  carriedIndex: number;
  capacityStore: { [index: number]: number };
  capacityIndex: number;
};

export type DepositRule = {
  progressStore: { [index: number]: number };
  progressIndex: number;
  goalStore: { [index: number]: number };
  goalIndex: number;
  carriedStore: { [index: number]: number };
  carriedIndex: number;
};

export const collectRules: Array<Array<CollectRule>> = [];
export const depositRules: Array<Array<DepositRule>> = [];

export function registerCollectRule(entity: number, rule: CollectRule): void {
  (collectRules[entity] ??= []).push(rule);
}

export function registerDepositRule(entity: number, rule: DepositRule): void {
  (depositRules[entity] ??= []).push(rule);
}
