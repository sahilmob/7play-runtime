export const stringify = (v: unknown) => JSON.stringify(v);

export const kvStr = (
  kv: Record<string, unknown>,
  omit: string[] = [],
): string => {
  const entries = Object.keys(kv)
    .filter((k) => !omit.includes(k))
    .map(
      (k) => `${k}: ${typeof kv[k] === "string" ? stringify(kv[k]) : kv[k]}`,
    );

  if (entries.length === 0) {
    return "{}";
  }

  return (
    "{\n" +
    entries.join(",\n") +
    "\n}"
  );
};
