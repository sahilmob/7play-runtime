import { inject } from "langium";
import {
  createDefaultSharedModule,
  type DefaultSharedModuleContext,
  type LangiumSharedServices,
} from "langium/lsp";
import { SevenPlayGeneratedSharedModule } from "@/generated/module";

export function createSevenPlaySharedServices(
  context: DefaultSharedModuleContext,
): LangiumSharedServices {
  return inject(createDefaultSharedModule(context), SevenPlayGeneratedSharedModule);
}
