#!/usr/bin/env node
// Integrity of the vendored @resana/ui copy. Every Resana product repo carries the same
// packages/ui tree until resana-ai/resana-ui publishes to GitHub Packages (ADR 0002 in each repo);
// CI runs `node packages/ui/scripts/vendor-hash.mjs --check` so a local edit cannot drift silently.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set([
  "node_modules",
  "storybook-static",
  "coverage",
  ".turbo",
  "VENDOR.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".pnpmfile.cjs",
]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const hash = createHash("sha256");
for (const file of walk(root).sort()) {
  hash.update(relative(root, file).split("\\").join("/"));
  hash.update("\0");
  hash.update(readFileSync(file));
  hash.update("\0");
}
const digest = hash.digest("hex");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const vendorFile = join(root, "VENDOR.json");

if (process.argv.includes("--check")) {
  const recorded = JSON.parse(readFileSync(vendorFile, "utf8"));
  if (recorded.sha256 !== digest || recorded.version !== pkg.version) {
    console.error(
      `@resana/ui drifted from the vendored release ${recorded.version} (${recorded.sha256.slice(0, 12)} ≠ ${digest.slice(0, 12)}).`,
    );
    console.error("Change the design system in resana-ai/resana-ui and re-vendor it into every product.");
    process.exit(1);
  }
  console.log(`@resana/ui ${pkg.version} ✓ ${digest.slice(0, 12)}`);
} else {
  writeFileSync(
    vendorFile,
    `${JSON.stringify({ package: pkg.name, version: pkg.version, source: "https://github.com/resana-ai/resana-ui", sha256: digest }, null, 2)}\n`,
  );
  console.log(`VENDOR.json → ${digest}`);
}
