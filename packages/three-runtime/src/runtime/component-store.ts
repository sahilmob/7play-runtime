export type NumericStoreKind = "f32" | "f64" | "i8" | "i16" | "i32" | "ui8" | "ui16" | "ui32";

export type NumericStoreSchema = Record<string, NumericStoreKind>;

export type NumericStoreComponent<TSchema extends NumericStoreSchema> = {
  [TField in keyof TSchema]: number[];
};

export type ObjectStoreSchema = Record<string, true>;

export type ObjectStoreComponent<TSchema extends ObjectStoreSchema> = {
  [TField in keyof TSchema]: unknown[];
};

export function createTagComponent<
  TComponent extends object = Record<string, never>,
>(): TComponent {
  return Object.create(null) as TComponent;
}

export function createStoreComponent<const TSchema extends NumericStoreSchema>(
  schema: TSchema,
): NumericStoreComponent<TSchema> {
  const component = createTagComponent<NumericStoreComponent<TSchema>>();
  for (const field of Object.keys(schema) as Array<keyof TSchema>) {
    component[field] = [];
  }
  return component;
}

export function createObjectStoreComponent<const TSchema extends ObjectStoreSchema>(
  schema: TSchema,
): ObjectStoreComponent<TSchema> {
  const component = createTagComponent<ObjectStoreComponent<TSchema>>();
  for (const field of Object.keys(schema) as Array<keyof TSchema>) {
    component[field] = [];
  }
  return component;
}
