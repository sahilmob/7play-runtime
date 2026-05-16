import { defineComponent, Types } from "bitecs";

export const ProgressionBuildZone = defineComponent();
export const CollectSource = defineComponent({ queued: Types.ui8 });
export const DepositBuild = defineComponent({ queued: Types.ui8 });
export const CarrierState = defineComponent({ carried: Types.f32, capacity: Types.f32 });
export const SourceStockState = defineComponent({ stock: Types.f32 });
export const BuildProgressState = defineComponent({
  progress: Types.f32,
  goal: Types.f32,
  complete: Types.ui8,
  hovered: Types.ui8,
});
export const ActivationState = defineComponent({ unlocked: Types.ui8 });

export type CollectRule = {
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
