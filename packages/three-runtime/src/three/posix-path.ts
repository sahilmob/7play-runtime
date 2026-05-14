const splitPosixPath = (value: string): string[] => value.split("/").filter(Boolean);

const dirnamePosix = (value: string): string => {
  const parts = splitPosixPath(value);
  parts.pop();
  return parts.join("/");
};

export const normalizePosix = (value: string): string => {
  const normalizedParts: string[] = [];

  for (const part of value.split("/")) {
    if (part === "" || part === ".") {
      continue;
    }

    if (part === "..") {
      normalizedParts.pop();
      continue;
    }

    normalizedParts.push(part);
  }

  return normalizedParts.join("/");
};

export const resolveRelativePosixImport = (importer: string, specifier: string): string =>
  normalizePosix(`${dirnamePosix(importer)}/${specifier}`);
