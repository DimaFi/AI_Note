const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = process.cwd();
const cacheDir = path.join(root, ".ai-note");
const cachePath = path.join(cacheDir, "electron-rebuild.json");
const binaryPath = path.join(
  root,
  "node_modules",
  "better-sqlite3",
  "build",
  "Release",
  "better_sqlite3.node"
);

function getElectronVersion() {
  try {
    const pkgPath = require.resolve("electron/package.json", { paths: [root] });
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    return pkg.version;
  } catch {
    return null;
  }
}

function readCache() {
  try {
    const data = fs.readFileSync(cachePath, "utf8");
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function writeCache(version) {
  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }
  fs.writeFileSync(cachePath, JSON.stringify({ electronVersion: version }, null, 2));
}

const electronVersion = getElectronVersion();
if (!electronVersion) {
  console.error("Electron is not installed. Run npm install first.");
  process.exit(1);
}

const cached = readCache();
if (cached?.electronVersion === electronVersion && fs.existsSync(binaryPath)) {
  process.exit(0);
}

const npmArgs = [
  "rebuild",
  "better-sqlite3",
  "--runtime=electron",
  `--target=${electronVersion}`,
  "--dist-url=https://electronjs.org/headers"
];

const result =
  process.platform === "win32"
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", "npm", ...npmArgs], { stdio: "inherit" })
    : spawnSync("npm", npmArgs, { stdio: "inherit" });

if (result.status === 0) {
  writeCache(electronVersion);
}

process.exit(result.status ?? 1);
