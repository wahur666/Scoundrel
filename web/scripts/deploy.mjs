// Build the game into ../deploy/site and pack the deploy folder for copying to a server.
//   npm run deploy
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(web, "..");
const site = join(root, "deploy", "site");
const bundle = join(root, "scoundrel-deploy.tar.gz");

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const bin = (p) => join(web, "node_modules", p);
run(process.execPath, [bin("typescript/bin/tsc"), "--noEmit"], web);
run(process.execPath, [bin("vite/bin/vite.js"), "build", "--outDir", site, "--emptyOutDir"], web);
if (!existsSync(join(site, "index.html"))) throw new Error("build produced no index.html");

rmSync(bundle, { force: true });
run("tar", ["-czf", "scoundrel-deploy.tar.gz", "deploy"], root);
console.log(`\nSite:   ${site}\nBundle: ${bundle}`);
