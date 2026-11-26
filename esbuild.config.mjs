import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "esbuild";

const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
const vaultDir = process.env.OBSIDIAN_VAULT_DIR;
const configDir = process.env.OBSIDIAN_CONFIG_DIR || (vaultDir && join(vaultDir, ".obsidian"));

if (configDir && !(await stat(configDir).catch(() => null))?.isDirectory()) {
  throw new Error(`Vault config directory does not exist: ${configDir}`);
}

const outputDir = resolve(configDir ? join(configDir, "plugins") : "dist", manifest.id);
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
