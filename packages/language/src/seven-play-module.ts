import type { DefaultSharedModuleContext, LangiumSharedServices } from "langium/lsp";
import {
  createSevenPlayCoreServices,
  type SevenPlayCoreAddedServices,
  type SevenPlayCoreServices,
} from "@/core/services";
import { registerCoreValidationChecks } from "@/core/validation/register-validation";
import { createSevenPlaySharedServices } from "@/services/shared";
import {
  createSevenPlay2DServices,
  type SevenPlay2DAddedServices,
  type SevenPlay2DServices,
} from "@/two-d/services";
import { registerTwoDValidationChecks } from "@/two-d/validation/register-validation";

export type { SevenPlayCoreAddedServices, SevenPlayCoreServices };
export type { SevenPlay2DAddedServices, SevenPlay2DServices };

// Backward-compatible alias for callers that currently target the authored 2D language surface.
export type SevenPlayAddedServices = SevenPlay2DAddedServices;
export type SevenPlayServices = SevenPlay2DServices;

export function createSevenPlayServices(context: DefaultSharedModuleContext): {
  shared: LangiumSharedServices;
  SevenPlayCore: SevenPlayCoreServices;
  SevenPlay2D: SevenPlay2DServices;
} {
  const shared = createSevenPlaySharedServices(context);
  const SevenPlayCore = createSevenPlayCoreServices(shared);
  const SevenPlay2D = createSevenPlay2DServices(shared);

  shared.ServiceRegistry.register(SevenPlayCore);
  shared.ServiceRegistry.register(SevenPlay2D);
  registerCoreValidationChecks(SevenPlayCore);
  registerTwoDValidationChecks(SevenPlay2D);
  if (!context.connection) {
    shared.workspace.ConfigurationProvider.initialized({});
  }

  return { shared, SevenPlayCore, SevenPlay2D };
}
