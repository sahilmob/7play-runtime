import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const rootDir = process.cwd();
const workspaceRoots = ["apps", "packages"];
const candidateEntries = [
  "src/main.ts",
  "src/main.tsx",
  "src/index.ts",
  "src/index.tsx",
  "src/browser.ts",
  "src/esbuild.ts",
  "src/esbuild-plugin.ts",
  "src/plugin.ts",
  "src/service.ts",
  "src/demo.ts",
  "src/extension/main.ts",
  "src/language/main.ts",
];

function collectWorkspaceEntries() {
  const entries = [];

  for (const workspaceRoot of workspaceRoots) {
    const workspaceRootPath = path.join(rootDir, workspaceRoot);
    const workspaceDirs = readdirSync(workspaceRootPath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    for (const workspaceDir of workspaceDirs) {
      const workspacePath = path.join(workspaceRootPath, workspaceDir);
      if (!existsSync(path.join(workspacePath, "package.json"))) continue;

      for (const candidateEntry of candidateEntries) {
        const candidatePath = path.join(workspacePath, candidateEntry);
        if (!existsSync(candidatePath)) continue;

        entries.push(path.relative(rootDir, candidatePath));
      }
    }
  }

  return entries;
}

const entries = collectWorkspaceEntries();

if (entries.length === 0) {
  console.error("No deadfile entrypoints were found in apps/* or packages/*.");
  process.exit(1);
}

const result = spawnSync(
  "pnpm",
  [
    "exec",
    "deadfile",
    ...entries,
    "--dir",
    rootDir,
    "--ci",
    "--exclude",
    "dist",
    "--exclude",
    "out",
    "--exclude",
    "coverage",
    "--exclude",
    ".turbo",
    "--exclude",
    "node_modules",
  ],
  {
    cwd: rootDir,
    stdio: "inherit",
  },
);

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
