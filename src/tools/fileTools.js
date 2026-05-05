import fs from "node:fs/promises";
import path from "node:path";

function resolveInside(baseDir, relativePath) {
  const base = path.resolve(baseDir);
  const target = path.resolve(base, relativePath);

  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`Refusing to access path outside output directory: ${relativePath}`);
  }

  return target;
}

export async function ensureDirectory(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function writeOutputFile(baseDir, relativePath, content) {
  const target = resolveInside(baseDir, relativePath);
  await ensureDirectory(path.dirname(target));
  await fs.writeFile(target, content, "utf8");
  return target;
}

export async function readOutputFile(baseDir, relativePath) {
  const target = resolveInside(baseDir, relativePath);
  return fs.readFile(target, "utf8");
}

export async function listOutputFiles(baseDir) {
  await ensureDirectory(baseDir);
  const entries = await fs.readdir(baseDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}
