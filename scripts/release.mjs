import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const manifestPath = "manifest.json";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const runGit = (...args) => execFileSync("git", args, { stdio: "inherit" });

function release() {
  const [requestedVersion, ...extra] = process.argv.slice(2);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const current = VERSION.exec(manifest.version);
  if (!current) throw new Error("manifest.json must have a plain numeric version.");
  const version = requestedVersion ?? `${current[1]}.${current[2]}.${BigInt(current[3]) + 1n}`;
  const next = VERSION.exec(version);
  if (extra.length || !next) throw new Error("Usage: npm run release -- [MAJOR.MINOR.PATCH]");
  const firstDifference = next.slice(1).findIndex((part, index) => part !== current[index + 1]);
  if (firstDifference === -1 || BigInt(next[firstDifference + 1]) < BigInt(current[firstDifference + 1])) {
    throw new Error(`Release version must be newer than ${manifest.version}.`);
  }
  if (git("branch", "--show-current") !== "main" || git("status", "--porcelain")) {
    throw new Error("Run releases from a clean main branch with all intended changes committed.");
  }

  const tag = `refs/tags/${version}`;
  if (git("tag", "--list", version) || git("ls-remote", "--tags", "origin", tag)) {
    throw new Error(`Tag ${version} already exists.`);
  }
  execFileSync("npm", ["run", "check"], { stdio: "inherit" });

  manifest.version = version;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  runGit("commit", "-m", `Release ${version}`, "--", manifestPath);
  runGit("tag", version);
  try {
    runGit("push", "--atomic", "origin", "main", tag);
  } catch {
    throw new Error(`Release commit and tag are local. After fixing the push error, retry with git push --atomic origin main ${tag}`);
  }
  console.log(`Pushed ${version}. GitHub Actions will build and publish the BRAT release.`);
}

try {
  release();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
