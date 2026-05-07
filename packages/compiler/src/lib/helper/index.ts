export const stringify = (v: unknown) => JSON.stringify(v);

export const kvStr = (kv: Record<string, unknown>, omit: string[] = []): string => {
  const entries = Object.keys(kv)
    .filter((k) => !omit.includes(k))
    .map((k) => `${k}: ${typeof kv[k] === "string" ? stringify(kv[k]) : kv[k]}`);

  if (entries.length === 0) {
    return "{}";
  }

  return "{\n" + entries.join(",\n") + "\n}";
};

export const getSpriteBindingKey = (id: string) => `sprite:${id}`;
export const getSoundBindingKey = (id: string) => `sound:${id}`;
export const toIdentifier = (value: string) => {
  const sanitized = value.replace(/[^A-Za-z0-9_$]/g, "_");
  const prefixed = /^[A-Za-z_$]/.test(sanitized) ? sanitized : `_${sanitized}`;

  return prefixed || "_binding";
};
export const getSoundControllerVarName = (id: string) => `soundController_${toIdentifier(id)}`;
export const getEventVarName = (id: string) => `event_${toIdentifier(id)}`;
export const getLocalVarName = (id: string) => `local_${toIdentifier(id)}`;
