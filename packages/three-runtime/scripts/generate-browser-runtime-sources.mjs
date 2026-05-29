import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import * as esbuild from "esbuild";

const threeRuntimeProjectRoot = path.resolve(import.meta.dirname, "..");
const runtimeDirPath = path.join(threeRuntimeProjectRoot, "src/runtime");
const libDirPath = path.join(threeRuntimeProjectRoot, "src/lib");

const threeRoot = path.resolve(path.dirname(requireResolveFromProject("three")), "..");
const bitecsEntry = requireResolveFromProject("bitecs");
const bitecsRoot = path.resolve(
  path.dirname(bitecsEntry),
  bitecsEntry.includes(`${path.sep}dist${path.sep}core${path.sep}`) ? "../.." : "..",
);
const threeMeshBvhRoot = path.resolve(
  path.dirname(requireResolveFromProject("three-mesh-bvh")),
  "..",
);

const browserModuleEntries = [
  {
    key: "three/build/three.module.js",
    filePath: path.join(threeRoot, "build/three.module.js"),
  },
  {
    key: "three/examples/jsm/loaders/GLTFLoader.js",
    filePath: path.join(threeRoot, "examples/jsm/loaders/GLTFLoader.js"),
  },
  {
    key: "bitecs/dist/core/index.min.mjs",
    filePath: path.join(bitecsRoot, "dist/core/index.min.mjs"),
  },
  {
    key: "three-mesh-bvh/src/index.js",
    filePath: path.join(threeMeshBvhRoot, "src/index.js"),
  },
];

const modules = new Map();
const queue = [...browserModuleEntries];

while (queue.length > 0) {
  const current = queue.pop();
  if (!current || modules.has(current.key)) {
    continue;
  }

  const contents = readFileSync(current.filePath, "utf8");
  modules.set(current.key, contents);

  for (const specifier of collectRelativeSpecifiers(contents)) {
    const childKey = path.posix.normalize(
      path.posix.join(path.posix.dirname(current.key), specifier),
    );
    const childPath = path.join(path.dirname(current.filePath), specifier);

    if (!modules.has(childKey)) {
      queue.push({
        key: childKey,
        filePath: childPath,
      });
    }
  }
}

modules.set(
  "troika-three-text/dist/troika-three-text.esm.js",
  await bundleBrowserModule("troika-three-text"),
);
modules.set("rxjs", await bundleBrowserModule("rxjs"));
modules.set("popmotion/dist/es/index.mjs", await bundleBrowserModule("popmotion"));

const moduleOutputPath = path.join(
  threeRuntimeProjectRoot,
  "src/generated/three-runtime-sources.ts",
);
const runtimeSourcesOutputPath = path.join(
  threeRuntimeProjectRoot,
  "src/generated/runtime-sources.ts",
);
mkdirSync(path.dirname(moduleOutputPath), { recursive: true });

const sortedEntries = [...modules.entries()].sort(([left], [right]) => left.localeCompare(right));

const moduleOutput = `export const threeRuntimeModuleSources: Record<string, string> = ${JSON.stringify(
  Object.fromEntries(sortedEntries),
)};\n`;

writeFileSync(moduleOutputPath, moduleOutput, "utf8");
writeFileSync(
  runtimeSourcesOutputPath,
  `export const threeRuntimeTsSources: Record<string, string> = ${JSON.stringify(
    collectRuntimeSources(),
  )};\n`,
  "utf8",
);

function requireResolveFromProject(specifier) {
  return createRequire(import.meta.url).resolve(specifier, { paths: [threeRuntimeProjectRoot] });
}

async function bundleBrowserModule(specifier) {
  const result = await esbuild.build({
    absWorkingDir: threeRuntimeProjectRoot,
    bundle: true,
    entryPoints: [specifier],
    format: "esm",
    platform: "browser",
    target: "es2020",
    write: false,
    external: ["three"],
  });

  const outputFile = result.outputFiles?.[0];
  if (!outputFile) {
    throw new Error(`Failed to bundle browser module ${specifier}`);
  }

  return outputFile.text;
}

function collectRelativeSpecifiers(source) {
  const specifiers = new Set();
  const regex = /\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?["'](\.{1,2}\/[^"']+)["']/g;

  for (const match of source.matchAll(regex)) {
    if (match[1]) {
      specifiers.add(match[1]);
    }
  }

  return [...specifiers];
}

function collectRuntimeSources() {
  const sources = {};

  collectTsSources(sources, runtimeDirPath, "@7play/three-runtime/runtime");
  collectTsSources(sources, libDirPath, "@7play/three-runtime/lib");

  return sources;
}

function collectTsSources(sources, rootDirPath, modulePrefix) {
  for (const filePath of collectFiles(rootDirPath)) {
    if (!filePath.endsWith(".ts")) continue;

    const relativePath = path.relative(rootDirPath, filePath).replaceAll(path.sep, "/");
    const modulePath = relativePath.replace(/\.ts$/, "");
    const moduleId = `${modulePrefix}/${modulePath}`;
    const contents = readFileSync(filePath, "utf8");
    sources[moduleId] = contents;

    if (modulePath.endsWith("/index")) {
      const bareModuleId = `${modulePrefix}/${modulePath.slice(0, -"/index".length)}`;
      sources[bareModuleId] = contents;
    }
  }
}

function collectFiles(dirPath) {
  const files = [];
  for (const entry of readdirSync(dirPath)) {
    const fullPath = path.join(dirPath, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}
