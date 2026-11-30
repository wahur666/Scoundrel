// Build the game and pack everything the server needs into scoundrel-deploy.tar.gz (repo root).
// Extracting the archive creates a scoundrel/ folder next to it. See deploy/README.md.
//   npm run deploy
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(web, "..");
const kit = join(root, "deploy"); // Dockerfile, compose.yaml, httpd.conf, README.md
const site = join(kit, "site");
const { version } = JSON.parse(readFileSync(join(web, "package.json"), "utf8"));
// Fixed name, so the same deploy command works for every release; the version is in scoundrel/VERSION.
const name = "scoundrel-deploy.tar.gz";
const bundle = join(root, name);
const staging = join(web, "dist-deploy");
const folder = join(staging, "scoundrel");

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit" });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
}

// 1. Type-check and build the game into deploy/site.
const bin = (p) => join(web, "node_modules", p);
run(process.execPath, [bin("typescript/bin/tsc"), "--noEmit"], web);
run(process.execPath, [bin("vite/bin/vite.js"), "build", "--outDir", site, "--emptyOutDir"], web);
if (!existsSync(join(site, "index.html"))) throw new Error("build produced no index.html");

// 2. Stage the kit as scoundrel/ so the archive unpacks into one folder.
rmSync(staging, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
for (const entry of readdirSync(kit)) {
  // Never ship a local .env: extracting an update must not overwrite the server's settings.
  if (entry === ".env") continue;
  const from = join(kit, entry);
  const to = join(folder, entry);
  if (entry === "site") cpSync(from, to, { recursive: true });
  // Config files go to a Linux server: force LF line endings (BusyBox httpd reads "\r" as part of the MIME type).
  else writeFileSync(to, readFileSync(from, "utf8").replace(/\r\n/g, "\n"));
}
writeFileSync(join(folder, "VERSION"), `${version}\n`);

// 3. Pack it.
rmSync(bundle, { force: true });
// Relative paths: GNU tar would read "D:\..." as a remote host.
run("tar", ["-czf", name, "-C", relative(root, staging).split("\\").join("/"), "scoundrel"], root);
rmSync(staging, { recursive: true, force: true });
console.log(`
Version: ${version}
Bundle:  ${bundle}

Copy it to the server, then in the directory you copied it to:
  rm -rf scoundrel/site && tar -xzf ${name} && cd scoundrel && docker compose up -d --build`);
