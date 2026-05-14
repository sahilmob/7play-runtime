import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const projectRoot = path.resolve(import.meta.dirname, "..");
const runtimeSourcePath = path.join(projectRoot, "src/runtime.ts");

const threeRoot = path.resolve(path.dirname(requireResolveFromProject("three")), "..");
const bitecsRoot = path.resolve(path.dirname(requireResolveFromProject("bitecs")), "..");
const threeMeshBvhRoot = path.resolve(
  path.dirname(requireResolveFromProject("three-mesh-bvh")),
  "..",
);

const entries = [
  {
    key: "three/build/three.module.js",
    filePath: path.join(threeRoot, "build/three.module.js"),
  },
  {
    key: "three/examples/jsm/loaders/GLTFLoader.js",
    filePath: path.join(threeRoot, "examples/jsm/loaders/GLTFLoader.js"),
  },
  {
    key: "bitecs/dist/index.mjs",
    filePath: path.join(bitecsRoot, "dist/index.mjs"),
  },
  {
    key: "three-mesh-bvh/src/index.js",
    filePath: path.join(threeMeshBvhRoot, "src/index.js"),
  },
];

const modules = new Map();
const queue = [...entries];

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

const moduleOutputPath = path.join(projectRoot, "src/generated/three-runtime-sources.ts");
const runtimeOutputPath = path.join(projectRoot, "src/generated/runtime-source.ts");
mkdirSync(path.dirname(moduleOutputPath), { recursive: true });

const sortedEntries = [...modules.entries()].sort(([left], [right]) => left.localeCompare(right));

const moduleOutput = `export const threeRuntimeModuleSources: Record<string, string> = ${JSON.stringify(
  Object.fromEntries(sortedEntries),
)};\n`;

writeFileSync(moduleOutputPath, moduleOutput, "utf8");
writeFileSync(
  runtimeOutputPath,
  `export const threeRuntimeSource = ${JSON.stringify(readFileSync(runtimeSourcePath, "utf8"))};\n`,
  "utf8",
);

function requireResolveFromProject(specifier) {
  return createRequire(import.meta.url).resolve(specifier, { paths: [projectRoot] });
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
