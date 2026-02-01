const { spawn, spawnSync } = require("node:child_process");
const path = require("node:path");

const root = process.cwd();
const electronBinary = (() => {
  try {
    return require("electron");
  } catch {
    console.error("Electron is not installed. Run npm install first.");
    process.exit(1);
  }
})();

const rebuild = spawnSync(process.execPath, [path.join(root, "scripts", "rebuild-electron.cjs")], {
  stdio: "inherit"
});

if (rebuild.status !== 0) {
  process.exit(rebuild.status ?? 1);
}

const serverScript = path.join(root, "apps", "server", "dist", "index.js");
const desktopScript = path.join(root, "apps", "desktop", "dist", "electron.js");

const server = spawn(process.execPath, [path.join(root, "scripts", "run-electron-node.cjs"), serverScript], {
  stdio: "inherit",
  env: { ...process.env }
});

server.on("exit", (code) => {
  if (code && code !== 0) {
    console.error(`Server exited with code ${code}`);
  }
});

const desktop = spawn(electronBinary, [desktopScript], {
  stdio: "inherit",
  env: { ...process.env }
});

desktop.on("exit", (code) => {
  if (!server.killed) {
    server.kill();
  }
  process.exit(code ?? 0);
});

process.on("SIGINT", () => {
  if (!server.killed) {
    server.kill();
  }
  if (!desktop.killed) {
    desktop.kill();
  }
  process.exit(0);
});
