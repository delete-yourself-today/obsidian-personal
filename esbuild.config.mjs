import { copyFile, mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "esbuild";

const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
const outputDir = resolve("dist", manifest.id);
await mkdir(outputDir, { recursive: true });
await copyFile("manifest.json", join(outputDir, "manifest.json"));

console.log(`Building Personal Tools in ${outputDir}`);
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  target: "es2018",
  minify: true,
  outfile: join(outputDir, "main.js"),
  logLevel: "info",
});
