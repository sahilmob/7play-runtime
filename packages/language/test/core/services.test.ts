import { describe, expect, test } from "vitest";
import { EmptyFileSystem } from "langium";
import { createSevenPlayServices } from "@7play/language";

describe("core/services", () => {
  test("keep authored validators out of core services", () => {
    const services = createSevenPlayServices(EmptyFileSystem);

    expect("ProgramValidator" in (services.SevenPlayCore.validation as object)).toBe(false);
    expect("EntityValidator" in (services.SevenPlayCore.validation as object)).toBe(false);
    expect("ProgramValidator" in (services.SevenPlay2D.validation as object)).toBe(true);
    expect("EntityValidator" in (services.SevenPlay2D.validation as object)).toBe(true);
  });
});
