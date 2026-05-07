import { CompiledInput } from "@/validation/validation-types";

export const createInput = <T extends CompiledInput>(input: T) => input;
