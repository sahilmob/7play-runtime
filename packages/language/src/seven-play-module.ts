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
import {
  createSevenPlay3DServices,
  type SevenPlay3DAddedServices,
  type SevenPlay3DServices,
} from "@/three-d/services";
import { registerThreeDValidationChecks } from "@/three-d/validation/register-validation";

export type { SevenPlayCoreAddedServices, SevenPlayCoreServices };
export type { SevenPlay2DAddedServices, SevenPlay2DServices };
export type { SevenPlay3DAddedServices, SevenPlay3DServices };

// Backward-compatible alias for callers that currently target the authored 2D language surface.
export type SevenPlayAddedServices = SevenPlay2DAddedServices;
export type SevenPlayServices = SevenPlay2DServices;

export function createSevenPlayServices(context: DefaultSharedModuleContext): {
  shared: LangiumSharedServices;
  SevenPlayCore: SevenPlayCoreServices;
  SevenPlay2D: SevenPlay2DServices;
  SevenPlay3D: SevenPlay3DServices;
} {
  const shared = createSevenPlaySharedServices(context);
  const SevenPlayCore = createSevenPlayCoreServices(shared);
  const SevenPlay2D = createSevenPlay2DServices(shared);
  const SevenPlay3D = createSevenPlay3DServices(shared);

  shared.ServiceRegistry.register(SevenPlayCore);
  shared.ServiceRegistry.register(SevenPlay2D);
  shared.ServiceRegistry.register(SevenPlay3D);
  registerCoreValidationChecks(SevenPlayCore);
  registerTwoDValidationChecks(SevenPlay2D);
  registerThreeDValidationChecks(SevenPlay3D);
  if (!context.connection) {
    shared.workspace.ConfigurationProvider.initialized({});
  }

  return { shared, SevenPlayCore, SevenPlay2D, SevenPlay3D };
}
