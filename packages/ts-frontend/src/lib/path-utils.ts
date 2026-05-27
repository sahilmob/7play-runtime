export function resolveSiblingVirtualFilePath(filePath: string, siblingFileName: string): string {
  const unixIndex = filePath.lastIndexOf("/");
  const windowsIndex = filePath.lastIndexOf("\\");
  const separatorIndex = Math.max(unixIndex, windowsIndex);

  if (separatorIndex === -1) {
    return siblingFileName;
  }

  return `${filePath.slice(0, separatorIndex + 1)}${siblingFileName}`;
}
