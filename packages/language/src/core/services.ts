import { inject, type Module } from "langium";
import { createDefaultModule, type LangiumServices, type LangiumSharedServices } from "langium/lsp";
import { SevenPlayCoreGeneratedModule } from "@/generated/module";
export type SevenPlayCoreAddedServices = {};

export type SevenPlayCoreServices = LangiumServices & SevenPlayCoreAddedServices;

export const SevenPlayCoreModule: Module<SevenPlayCoreServices, SevenPlayCoreAddedServices> = {};

export function createSevenPlayCoreServices(shared: LangiumSharedServices): SevenPlayCoreServices {
  return inject(createDefaultModule({ shared }), SevenPlayCoreGeneratedModule, SevenPlayCoreModule);
}
